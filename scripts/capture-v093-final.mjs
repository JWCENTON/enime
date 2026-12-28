import {chromium} from '@playwright/test';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=swiftshader','--enable-webgl','--no-sandbox']});
for(const width of [390,430]){
const page=await browser.newPage({viewport:{width,height:width===390?844:932}});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://localhost:5173/');await page.waitForFunction(()=>!document.querySelector('#start').disabled,{},{timeout:90000});await page.click('#nova');await page.click('#start');await page.click('#skip-intro');await page.waitForFunction(()=>window.enime?.time>.2);await page.screenshot({path:'artifacts/v0.9.3/screenshots/final-start-'+width+'.png'});await page.waitForFunction(()=>window.enime?.time>5,{},{timeout:180000});await page.screenshot({path:'artifacts/v0.9.3/screenshots/final-rewards-'+width+'.png'});console.log(width,await page.evaluate(()=>window.enime),errors);await page.close();if(errors.length)process.exitCode=1;
}
await browser.close();
