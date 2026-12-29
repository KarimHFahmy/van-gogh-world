// Photographs the world from straight above for the map: node tools/build_map.cjs   (writes assets/map.webp)
// The box below must match MAP in src/main.js. Needs playwright.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const X0 = -128, X1 = 78, Z0 = -150, Z1 = 118, W = 900, H = Math.round(W * (Z1 - Z0) / (X1 - X0)), T = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(root, q.url.split('?')[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: W, height: H } }); p.on('pageerror', e => console.log(e.message));
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => window.world, null, { timeout: 60000 });
  await p.addStyleTag({ content: 'body>*:not(#view){display:none!important}' });
  const url = await p.evaluate(async ([X0, X1, Z0, Z1, W, H]) => {
    const { THREE, cardSets, stream, arrived, U } = await import('/src/core.js'), { crowd, cast } = await import('/src/people.js'), { setSky, skyTick } = await import('/src/sky.js'), w = world; w.gl.setAnimationLoop(null); setSky('olive', true); skyTick(0, w.cam);
    const t = performance.now(); do { for (const [x, z] of [[0, 0], [-90, 0], [40, 60], [0, -90]]) stream(x, z, true); await new Promise(r => setTimeout(r, 30)); } while ([[0, 0], [-90, 0], [40, 60], [0, -90]].some(q => arrived(...q, 150) < 1) && performance.now() - t < 20000);
    U.fogNear.value = 1e5; U.fogFar.value = 2e5; const c = new THREE.OrthographicCamera((X0 - X1) / 2, (X1 - X0) / 2, (Z1 - Z0) / 2, (Z0 - Z1) / 2, 1, 400); c.position.set((X0 + X1) / 2, 200, (Z0 + Z1) / 2); c.up.set(0, 0, -1); c.lookAt((X0 + X1) / 2, 0, (Z0 + Z1) / 2);
    w.scene.traverse(o => { o.frustumCulled = false; if (o.geometry) { o.visible = true; o.geometry.computeBoundingSphere?.(); const r = o.geometry.boundingSphere?.radius; if (r > 280 && o.position.y > -50 && o.material?.side === 1) o.visible = false; } }); for (const q of cast) q.m.visible = false; for (const s of cardSets) s.m.visible = true;
    w.gl.setPixelRatio(1); w.gl.setSize(W, H); w.gl.render(w.scene, c); return w.gl.domElement.toDataURL('image/webp', .82); }, [X0, X1, Z0, Z1, W, H]);
  fs.writeFileSync(path.join(root, 'assets/map.webp'), Buffer.from(url.split(',')[1], 'base64')); await b.close(); srv.close();
})().catch(e => { console.log(e.message); process.exit(1); });
