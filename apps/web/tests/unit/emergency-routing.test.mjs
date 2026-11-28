import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';

const source = await readFile(new URL('../../src/features/emergency/locations.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const { fetchPreviewRoute, osrmBrowserFallback, directRouteFallback } = await import(
  `data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`
);

const citiesSource = await readFile(new URL('../../src/lib/pakistan-cities.ts', import.meta.url), 'utf8');
const compiledCities = ts.transpileModule(citiesSource, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const { punjabCityCoords } = await import(
  `data:text/javascript;base64,${Buffer.from(compiledCities).toString('base64')}`
);

const origin = { latitude: 31.5204, longitude: 74.3587 };
const destination = { latitude: 31.5095, longitude: 74.3436 };

test('fetchPreviewRoute prefers server preview endpoint when available', async (t) => {
  const expected = {
    distanceKm: 2.9,
    durationSeconds: 240,
    geometry: {
      type: 'LineString',
      coordinates: [
        [origin.longitude, origin.latitude],
        [74.351, 31.515],
        [destination.longitude, destination.latitude],
      ],
    },
  };
  let requestedUrl = '';
  t.mock.method(globalThis, 'fetch', async (input) => {
    requestedUrl = String(input);
    return new Response(JSON.stringify(expected), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  });

  const route = await fetchPreviewRoute(origin, destination);
  assert.ok(requestedUrl.startsWith('/api/emergency-locations/route-preview?'));
  assert.equal(route.distanceKm, 2.9);
  assert.equal(route.approximate, undefined);
  assert.equal(route.geometry.coordinates.length, 3);
});

test('fetchPreviewRoute falls back to browser OSRM when server preview fails', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (input) => {
    const url = String(input);
    calls.push(url);
    if (url.startsWith('/api/emergency-locations/route-preview')) {
      return new Response(JSON.stringify({ code: 'LOCATION_PROVIDER_UNAVAILABLE' }), { status: 503 });
    }
    return new Response(JSON.stringify({
      code: 'Ok',
      routes: [{
        distance: 3100,
        duration: 280,
        geometry: {
          type: 'LineString',
          coordinates: [
            [origin.longitude, origin.latitude],
            [74.35, 31.514],
            [destination.longitude, destination.latitude],
          ],
        },
      }],
    }), { status: 200 });
  });

  const route = await fetchPreviewRoute(origin, destination);
  assert.equal(calls.length, 2);
  assert.ok(calls[1].startsWith('https://router.project-osrm.org/route/v1/driving/'));
  assert.equal(route.distanceKm, 3.1);
  assert.equal(route.durationSeconds, 280);
  assert.equal(route.geometry.coordinates.length, 3);
});

test('fetchPreviewRoute falls back to direct route only if both road providers fail', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 503 }));

  const route = await fetchPreviewRoute(origin, destination);
  const direct = directRouteFallback(origin, destination);
  assert.equal(route.approximate, true);
  assert.equal(route.distanceKm, direct.distanceKm);
  assert.equal(route.geometry.coordinates.length, 2);
});

test('osrmBrowserFallback validates malformed OSRM responses', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({ code: 'NoRoute', routes: [] }), { status: 200 }));
  await assert.rejects(() => osrmBrowserFallback(origin, destination), /No road route was found/);
});

test('punjabCityCoords resolves normalized Punjab city and district coordinates', () => {
  assert.deepEqual(punjabCityCoords('Lahore'), { latitude: 31.5204, longitude: 74.3587 });
  assert.deepEqual(punjabCityCoords('rawalpindi district'), { latitude: 33.5651, longitude: 73.0169 });
  assert.equal(punjabCityCoords('UnknownPlace'), null);
});
