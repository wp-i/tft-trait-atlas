import { mkdir, writeFile } from 'node:fs/promises';

const base = 'https://game.gtimg.cn/images/lol/act/img/tft/';
async function get(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(response.status + ' ' + url);
  return response;
}
const [chess, races, jobs, equipment] = await Promise.all(
  ['chess', 'race', 'job', 'equip'].map(async (name) => {
    const snapshot = await (await get(base + 'js/' + name + '.js')).json();
    if (snapshot.season !== '2026.S19')
      throw new Error('Unexpected season in ' + name);
    return snapshot;
  }),
);
const page = await (await get('https://tft.tools/info/set-19/units')).text();
const planner = new Map();
for (const match of page.matchAll(
  /(da_\w+):\$R\[\d+\]=\{id:\d+,range:[^}]*?code:"([a-f0-9]{3})"([^}]*)}/g,
)) {
  planner.set(match[1], {
    code: parseInt(match[2], 16),
    unlock: match[3].includes('unlock:!0'),
  });
}

const assets = new Map();
function asset(folder, id, url) {
  const dest = '/tft/' + folder + '/' + id + '.png';
  assets.set(dest, url);
  return dest;
}
const slug = (name) =>
  name.toLowerCase().replace(/^da_/, '').replaceAll('_', '-');
const traits = [...races.data, ...jobs.data].map((row) => {
  const id = slug(row.characterid);
  const breakpoints = Object.keys(row.level)
    .map(Number)
    .sort((a, b) => a - b);
  return {
    id,
    apiName: row.characterid,
    name: row.name,
    breakpoints,
    unique: breakpoints.length === 1 && breakpoints[0] === 1,
    icon: asset('traits', id, row.imagePath),
  };
});
const byApi = new Map(traits.map((t) => [t.apiName, t]));
const codes = {};
const champions = chess.data
  .filter((c) => Number(c.price) > 0)
  .flatMap((row) => {
    const apiName = row.hero_EN_name;
    const id = slug(apiName);
    const entry = planner.get(apiName.toLowerCase());
    if (!entry) throw new Error('Missing planner entry for ' + apiName);
    codes[apiName] = entry.code;
    const names = [row.raceIds, row.jobIds]
      .filter(Boolean)
      .join(',')
      .split(',')
      .map((k) => byApi.get(k).name);
    const image = asset('champions', id, base + 'champions/' + row.name);
    const bands =
      apiName === 'DA_Sona19'
        ? [
            'DA_KDA19',
            'DA_Heartsteel19',
            'DA_TrueDamage19',
            'DA_Pentakill19',
            'DA_IonicSpark19',
          ]
        : [null];
    return bands.map((band) => {
      const featured = band && byApi.get(band).name;
      const unitTraits = featured ? [...names, featured] : names;
      return {
        id: band ? id + '-' + slug(band) : id,
        apiName,
        name: row.displayName,
        cost: Number(row.price),
        traits: unitTraits,
        traitWeights: Object.fromEntries(unitTraits.map((name) => [name, 1])),
        image,
        group: row.displayName,
        slots:
          apiName === 'DA_BaronNashor19' ? 2 : apiName === 'DA_Sona19' ? 0 : 1,
        unlock: entry.unlock,
        featured,
      };
    });
  });
const craftRecipes = { spatula: {}, pan: {} };
const items = new Map(equipment.data.map((i) => [i.englishName, i]));
const emblems = equipment.data
  .filter((i) => i.englishName.endsWith('_Emblem'))
  .map((item) => {
    const trait = byApi.get(item.jobId === '0' ? item.raceId : item.jobId);
    if (item.formula) {
      const parts = item.formula.split(',');
      const tool = parts.includes('DA_Component_Spatula') ? 'spatula' : 'pan';
      const component = parts.find(
        (p) => !['DA_Component_Spatula', 'DA_Component_FryingPan'].includes(p),
      );
      craftRecipes[tool][trait.id] = items.get(component).name;
    }
    return {
      id: trait.id,
      name: item.name,
      shortName: trait.name,
      traitId: trait.id,
      traitName: trait.name,
      icon: asset('emblems', trait.id, item.imagePath),
      source: item.formula ? 'craftable' : 'drop',
    };
  })
  .sort((a, b) => a.shortName.localeCompare(b.shortName, 'zh-CN'));
const output = {
  meta: {
    set: 19,
    patch: '19.1',
    title: 'Prismatic Tour',
    locale: 'zh_CN',
    syncedAt: chess.time,
    source: '腾讯英雄联盟 / tactics.tools',
  },
  traits,
  champions,
  emblems,
  craftRecipes,
  professionEmblemIds: jobs.data.map((j) => slug(j.characterid)),
};
const queue = [...assets];
await Promise.all(
  Array.from({ length: 8 }, async () => {
    while (queue.length) {
      const [dest, url] = queue.pop();
      const bytes = Buffer.from(await (await get(url)).arrayBuffer());
      if (bytes.subarray(1, 4).toString() !== 'PNG')
        throw new Error('Invalid image ' + url);
      const filename = 'public' + dest;
      await mkdir(filename.slice(0, filename.lastIndexOf('/')), {
        recursive: true,
      });
      await writeFile(filename, bytes);
    }
  }),
);
for (const [file, data] of Object.entries({
  'tft-set19': output,
  'tft-set19-planner': codes,
})) {
  await writeFile(
    'app/data/' + file + '.json',
    JSON.stringify(data, null, 2) + '\n',
  );
}
console.log(
  Object.keys(codes).length,
  'units,',
  traits.length,
  'traits,',
  emblems.length,
  'emblems',
);
