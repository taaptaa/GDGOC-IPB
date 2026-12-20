import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
await mkdir('artifacts',{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});
const origin='http://127.0.0.1:5174';
const accounts=[
  {label:'Owner',id:'owner',email:'owner@laris.demo',password:'owner1234',home:'ringkasan',visible:['Ringkasan','Stok & bahan','Pemasaran','Kasir','Laporan'],denied:[]},
  {label:'Kasir',id:'cashier',email:'kasir@laris.demo',password:'kasir1234',home:'aktivitas',visible:['Kasir'],denied:['Ringkasan','Stok & bahan','Pemasaran','Laporan']},
  {label:'Manajer logistik',id:'logistics',email:'logistik@laris.demo',password:'stok1234',home:'stok',visible:['Stok & bahan'],denied:['Ringkasan','Kasir','Pemasaran','Laporan']},
  {label:'Tim marketing',id:'marketing',email:'marketing@laris.demo',password:'promo1234',home:'pemasaran',visible:['Pemasaran','Laporan'],denied:['Ringkasan','Stok & bahan','Kasir']},
];
try {
  for (const a of accounts) {
    const context=await browser.newContext({viewport:{width:1440,height:1000}});
    const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(origin+'/#laporan');
    await page.getByRole('heading',{name:'Masuk ke ruang kerja'}).waitFor();
    assert.equal(await page.getByRole('heading',{name:'Performa penjualan menu'}).count(),0);
    if(a.id==='owner'){await page.screenshot({path:'artifacts/login-desktop.png',fullPage:true});await page.getByRole('button',{name:'Isi akun demo'}).click();await page.locator('input[name=password]').fill('salah');await page.getByRole('button',{name:'Masuk sebagai Owner'}).click();await page.getByRole('alert').waitFor();assert.equal(await page.locator('main#main-content').count(),0);}
    await page.getByRole('radio',{name:new RegExp(a.label)}).check();
    await page.getByRole('button',{name:'Isi akun demo'}).click();
    await page.getByRole('button',{name:'Masuk sebagai '+a.label}).click();
    await page.locator('main#main-content h1').waitFor();
    assert.equal(new URL(page.url()).hash,'#'+a.home);
    const nav=page.getByRole('navigation',{name:'Navigasi utama'});
    for(const label of a.visible)assert.equal(await nav.getByRole('button',{name:new RegExp('^'+label)}).count(),1,`${a.id} missing ${label}`);
    for(const label of a.denied)assert.equal(await nav.getByRole('button',{name:new RegExp('^'+label)}).count(),0,`${a.id} sees ${label}`);
    for(const url of ['#ringkasan','#stok','#pemasaran','#aktivitas','#laporan','#pengaturan']){
      await page.goto(origin+'/'+url);
      await page.locator('main#main-content h1').waitFor();
      if(a.denied.some(label=>({ringkasan:'Ringkasan',stok:'Stok & bahan',pemasaran:'Pemasaran',aktivitas:'Kasir',laporan:'Laporan',pengaturan:'Pengaturan'})[url.slice(1)]===label)||url==='#pengaturan'&&a.id!=='owner')assert.equal(new URL(page.url()).hash,'#'+a.home,`${a.id} reached ${url}`);
    }
    if(a.id==='cashier'){
      await page.goto(origin+'/#aktivitas');
      await page.getByRole('heading',{name:'Menu kedai'}).waitFor();
      assert.equal(await page.getByRole('button',{name:'Aktivitas usaha'}).count(),0);
      assert.equal(await page.getByRole('button',{name:'Lihat takaran'}).count(),0);
      await page.getByRole('button',{name:'Tambah Americano'}).click();
      await page.getByRole('button',{name:'Lanjut pembayaran'}).click();
      await page.getByRole('button',{name:'Uang pas'}).click();
      await page.getByRole('button',{name:'Selesaikan pembayaran',exact:true}).click();
      await page.getByRole('heading',{name:'Pembayaran selesai'}).waitFor();
      await page.getByRole('button',{name:'Pesanan berikutnya'}).click();
      assert.equal((await page.evaluate(()=>JSON.parse(localStorage.getItem('laris:v1')))).sales.length,1);
      await page.screenshot({path:'artifacts/role-cashier.png',fullPage:true});
    }
    if(a.id==='logistics'){
      await page.goto(origin+'/#stok');await page.getByRole('heading',{name:'Takaran menu & pemakaian bahan'}).waitFor();
      assert.equal(await page.getByRole('button',{name:'Tambah bahan'}).count(),1);
      await page.screenshot({path:'artifacts/role-logistics.png',fullPage:true});
    }
    if(a.id==='marketing'){
      await page.goto(origin+'/#laporan');await page.getByRole('heading',{name:'Performa penjualan menu'}).waitFor();
      await page.goto(origin+'/#pemasaran');await page.getByRole('button',{name:'Tinjau rencana'}).first().click();
      await page.getByRole('button',{name:'Setujui rencana',exact:true}).click();
      await page.getByRole('button',{name:'Lihat rencana disetujui'}).waitFor();
      await page.screenshot({path:'artifacts/role-marketing.png',fullPage:true});
    }
    if(a.id==='owner')await page.screenshot({path:'artifacts/role-owner.png',fullPage:true});
    await page.reload();await page.locator('main#main-content h1').waitFor();
    if(a.id==='cashier'){await page.setViewportSize({width:390,height:844});await page.screenshot({path:'artifacts/role-cashier-mobile.png',fullPage:true});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}
    await page.getByRole('button',{name:'Keluar dari akun'}).click();
    await page.getByRole('heading',{name:'Masuk ke ruang kerja'}).waitFor();
    await page.goto(origin+'/#'+a.home);
    await page.getByRole('heading',{name:'Masuk ke ruang kerja'}).waitFor();
    assert.deepEqual(errors,[]);await context.close();
  }
  console.log('PASS: login, role-specific navigation, direct URL guard, refresh, logout, cashier sale, logistics tools, marketing campaign, no runtime errors.');
} finally {await browser.close()}
