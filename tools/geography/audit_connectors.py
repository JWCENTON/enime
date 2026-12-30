"""Audit network connectivity and footprint intersections without activating routes."""
import heapq
import json
import math
import xml.etree.ElementTree as ET
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / 'assets/world/krakow'
OUTPUT = ROOT / 'artifacts/v0.9.6/route-connectors.json'
REFERENCE = (50.05, 19.93)
METRES_PER_DEGREE = 111195
ALLOWED = {'footway', 'path', 'pedestrian', 'cycleway', 'living_street', 'residential',
           'service', 'tertiary', 'secondary', 'primary', 'unclassified'}


def local(point):
    latitude, longitude = point
    return ((longitude - REFERENCE[1]) * METRES_PER_DEGREE * math.cos(math.radians(REFERENCE[0])),
            -(latitude - REFERENCE[0]) * METRES_PER_DEGREE)


def decode(point, origin, wawel=False):
    x, z = point
    return (origin[0] - (x if wawel else z) / METRES_PER_DEGREE,
            origin[1] + (-z if wawel else x) /
            (METRES_PER_DEGREE * math.cos(math.radians(origin[0]))))


def accessible(tags):
    return (tags.get('highway') in ALLOWED and
            not any(tags.get(key) in {'no', 'private'} for key in ('access', 'foot')) and
            tags.get('indoor') != 'yes' and tags.get('covered') != 'yes' and
            tags.get('tunnel', 'no') == 'no' and float(tags.get('layer', '0')) >= 0)


def load_sources():
    nodes, roads, buildings = {}, {}, {}
    for source in sorted(DATA.glob('*source.osm')):
        tree = ET.parse(source).getroot()
        for node in tree.findall('node'):
            nodes[node.attrib['id']] = (float(node.attrib['lat']), float(node.attrib['lon']))
        for way in tree.findall('way'):
            tags = {tag.attrib['k']: tag.attrib['v'] for tag in way.findall('tag')}
            refs = [node.attrib['ref'] for node in way.findall('nd')]
            if 'building' in tags and len(refs) >= 4 and refs[0] == refs[-1]:
                buildings[way.attrib['id']] = refs
            elif accessible(tags):
                roads[way.attrib['id']] = refs, tags
    return nodes, roads, buildings


def build_graph(nodes, roads):
    graph = defaultdict(list)
    for refs, tags in roads.values():
        for first, second in zip(refs, refs[1:]):
            if first not in nodes or second not in nodes:
                continue
            distance = math.dist(local(nodes[first]), local(nodes[second]))
            if tags.get('oneway:foot') != '-1':
                graph[first].append((second, distance))
            if tags.get('oneway:foot') != 'yes':
                graph[second].append((first, distance))
    return graph


def search(graph, start, end, edge_clear=None):
    queue = [(0, start)]
    distances, parents = {start: 0}, {}
    while queue:
        cost, node = heapq.heappop(queue)
        if node == end:
            path = [end]
            while path[-1] != start:
                path.append(parents[path[-1]])
            return cost, path[::-1]
        if cost != distances[node]:
            continue
        for adjacent, edge_cost in graph[node]:
            if edge_clear and not edge_clear(node, adjacent):
                continue
            next_cost = cost + edge_cost
            if next_cost < distances.get(adjacent, math.inf):
                distances[adjacent] = next_cost
                parents[adjacent] = node
                heapq.heappush(queue, (next_cost, adjacent))
    return None, []


def footprint_grid(nodes, buildings):
    grid = defaultdict(list)
    for identifier, refs in buildings.items():
        if not all(ref in nodes for ref in refs):
            continue
        polygon = [local(nodes[ref]) for ref in refs]
        xs, zs = zip(*polygon)
        for x in range(math.floor((min(xs) - .45) / 16), math.floor((max(xs) + .45) / 16) + 1):
            for z in range(math.floor((min(zs) - .45) / 16), math.floor((max(zs) + .45) / 16) + 1):
                grid[x, z].append((identifier, polygon))
    return grid


def intersects(point, polygon):
    x, z = point
    inside = False
    for (ax, az), (bx, bz) in zip(polygon, polygon[1:]):
        dx, dz = bx - ax, bz - az
        extent = dx * dx + dz * dz
        parameter = min(1, max(0, ((x - ax) * dx + (z - az) * dz) / extent)) if extent else 0
        if math.hypot(x - ax - parameter * dx, z - az - parameter * dz) < .45:
            return True
        if (az > z) != (bz > z) and x < ax + (bx - ax) * (z - az) / (bz - az):
            inside = not inside
    return inside


def footprint_conflicts(path, grid):
    conflicts = set()
    projected = [local(point) for point in path]
    for a, b in zip(projected, projected[1:]):
        steps = max(1, math.ceil(math.dist(a, b) / .25))
        for i in range(steps + 1):
            fraction = i / steps
            point = (a[0] + (b[0] - a[0]) * fraction, a[1] + (b[1] - a[1]) * fraction)
            cell = tuple(math.floor(value / 16) for value in point)
            for identifier, polygon in grid[cell]:
                if intersects(point, polygon):
                    conflicts.add(identifier)
    return sorted(conflicts)


def main():
    nodes, roads, buildings = load_sources()
    graph = build_graph(nodes, roads)
    grid = footprint_grid(nodes, buildings)
    chapter = json.loads((DATA / 'chapter-sectors.json').read_text())
    first = json.loads((DATA / 'wawel-route.json').read_text())
    origin = json.loads((DATA / 'sector.json').read_text())['origin']
    end = decode(first['points'][-1], origin, True)
    results = []
    clearance_cache = {}

    def edge_clear(a, b):
        key = tuple(sorted((a, b)))
        if key not in clearance_cache:
            clearance_cache[key] = not footprint_conflicts([nodes[a], nodes[b]], grid)
        return clearance_cache[key]

    for row in chapter[1:]:
        start = decode(row['route'][0], row['origin'])
        a, b = [min(graph, key=lambda node: math.dist(local(point), local(nodes[node])))
                for point in (end, start)]
        length, path = search(graph, a, b)
        coordinates = [nodes[node] for node in path]
        conflicts = footprint_conflicts(coordinates, grid)
        alternative_length, alternative_path = (search(graph, a, b, edge_clear)
                                                if conflicts else (length, path))
        results.append({'from': row['level'] - 1, 'to': row['level'],
                        'directMeters': math.dist(local(end), local(start)), 'networkMeters': length,
                        'snapStartMeters': math.dist(local(end), local(nodes[a])),
                        'snapEndMeters': math.dist(local(start), local(nodes[b])),
                        'buildingConflicts': conflicts, 'path': coordinates,
                        'clearanceFilteredMeters': alternative_length,
                        'clearanceFilteredPath': [nodes[node] for node in alternative_path]})
        end = decode(row['route'][-1], row['origin'])
    OUTPUT.write_text(json.dumps(results, indent=2), encoding='utf8')
    for row in results:
        print(row['from'], row['to'], row['networkMeters'], row['buildingConflicts'], row['clearanceFilteredMeters'])


if __name__ == '__main__':
    main()
