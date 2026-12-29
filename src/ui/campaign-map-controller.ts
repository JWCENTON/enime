import chapterData from '../../assets/world/krakow/chapter-sectors.json';
import mapSource from '../../assets/world/krakow/sector.json';
import firstRoute from '../../assets/world/krakow/wawel-route.json';
import { plannedCampaignSectors } from '../campaign';
import { campaignRegistry } from '../campaign/campaign-registry';
import { localToGeographic } from '../world/geographic-coordinates';

export class CampaignMapController {
  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly list: HTMLElement,
  ) {}
  draw(level: number) {
    const c = this.canvas.getContext('2d');
    if (!c) return;
    this.canvas.width = 320;
    this.canvas.height = 260;
    c.fillStyle = '#0a2638';
    c.fillRect(0, 0, 320, 260);
    const point = (lat: number, lon: number) =>
      [18 + ((lon - 19.92) / 0.05) * 284, 242 - ((lat - 50.05) / 0.065) * 224] as const;
    const line = (points: readonly number[][], origin: readonly number[], wawel: boolean) => {
      c.beginPath();
      points.forEach((v, i) => {
        const geo = localToGeographic(v, origin, wawel);
        const [x, y] = point(geo.latitude, geo.longitude);
        if (i) c.lineTo(x, y);
        else c.moveTo(x, y);
      });
      c.stroke();
    };
    c.strokeStyle = '#287a9a';
    c.lineWidth = 5;
    for (const water of mapSource.waterways.filter((w) => w.name === 'Wisła'))
      line(water.points, mapSource.origin, true);
    c.lineWidth = 2;
    for (const sector of chapterData) {
      const first = sector.level === 1,
        points = first ? firstRoute.points : sector.route,
        origin = first ? mapSource.origin : sector.origin;
      c.strokeStyle =
        sector.level < level ? '#69e7a5' : sector.level === level ? '#ffe075' : '#7893a8';
      line(points, origin, first);
      const geo = localToGeographic(points[0], origin, first);
      const [x, y] = point(geo.latitude, geo.longitude);
      c.fillStyle = c.strokeStyle;
      c.beginPath();
      c.arc(x, y, sector.level % 5 === 0 ? 5 : 3, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#eefcff';
      c.font = '10px sans-serif';
      c.fillText(String(sector.level), x + 5, y - 3);
    }
    c.fillStyle = '#b8e3f4';
    c.font = '12px sans-serif';
    c.fillText('↑ MIECHÓW / WARSZAWA', 110, 14);
    this.list.textContent =
      `Kraków: ${campaignRegistry.lastLevel} grywalnych sektorów · plan: ${plannedCampaignSectors} w Polsce, finał Warszawa\n\n` +
      campaignRegistry.chapter.sectors
        .map(
          (s) =>
            (s.level < level ? '✓ ' : s.level === level ? '● ' : '○ ') +
            s.level +
            ' ' +
            s.location +
            (s.boss ? ' ◆' : ''),
        )
        .join('\n');
  }
}
