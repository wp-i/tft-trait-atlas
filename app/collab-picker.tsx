'use client';

import { useState } from 'react';
import { Check, ChevronRight, RotateCcw, Search, X } from 'lucide-react';
import StaticImage from '@/components/static-image';
import { Switch } from '@/components/ui/switch';
import type { Champion } from '@/app/lib/optimizer';

type Props = {
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
  picks: string[];
  onPick: (ids: string[]) => void;
  matches: string[][];
  champions: Champion[];
};

const costs = [1, 2, 3, 4, 5];

export default function CollabPicker({
  enabled,
  onToggle,
  picks,
  onPick,
  matches,
  champions,
}: Props) {
  const [query, setQuery] = useState('');
  const [cost, setCost] = useState(0);
  const resolved = matches.length === 1 ? matches[0] : undefined;
  const byId = new Map(champions.map((champion) => [champion.id, champion]));
  const possible = new Set(matches.flat());
  const search = query.trim().toLowerCase();
  const options = champions.filter(
    (champion) =>
      possible.has(champion.id) &&
      !picks.includes(champion.id) &&
      (!cost || cost === champion.cost) &&
      (champion.name.includes(search) || champion.id.includes(search)),
  );

  function select(ids: string[]) {
    onPick(ids);
    setQuery('');
    setCost(0);
  }

  return (
    <section aria-label="本局合奏" className="collab-panel mb-4">
      <div className="flex items-center justify-between gap-3">
        <label
          aria-label="本局合奏"
          htmlFor="collab-switch"
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5"
        >
          <StaticImage
            src="./tft/traits/collab19.png"
            width={32}
            height={32}
            alt=""
            className="collab-icon"
          />
          <span>
            <strong className="block text-sm font-semibold text-[#e9e4d8]">
              本局合奏
            </strong>
            <span className="block text-xs text-[#9caaa3]">
              {enabled && resolved
                ? '本局组合已计入计算'
                : '点选已知弈子，自动匹配整组'}
            </span>
          </span>
        </label>
        <Switch
          id="collab-switch"
          aria-label="计入本局合奏"
          checked={enabled}
          onCheckedChange={onToggle}
        />
      </div>

      {enabled && (
        <div className="mt-3 border-t border-white/8 pt-3">
          {resolved ? (
            <>
              <div className="collab-members" aria-label="本局合奏成员">
                {resolved.map((id) => {
                  const champion = byId.get(id)!;
                  return (
                    <div className="collab-unit" key={id} title={champion.name}>
                      <StaticImage
                        src={'.' + champion.image}
                        alt=""
                        width={38}
                        height={38}
                        data-cost={champion.cost}
                      />
                      <span>{champion.name}</span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#9caaa3]">娑娜上场时额外计 1 合奏</span>
                <button
                  type="button"
                  className="collab-action"
                  onClick={() => select([])}
                >
                  <RotateCcw size={13} /> 重选本局
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="collab-search">
                <Search size={15} aria-hidden="true" />
                <input
                  aria-label="搜索合奏弈子"
                  placeholder="搜索弈子"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.nativeEvent.isComposing) return;
                    if (event.key === 'Enter' && options.length === 1) {
                      event.preventDefault();
                      select([...picks, options[0].id]);
                    }
                    if (event.key === 'Escape') setQuery('');
                  }}
                />
                {query && (
                  <button
                    type="button"
                    aria-label="清除搜索"
                    onClick={() => setQuery('')}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
              <fieldset aria-label="按费用筛选" className="my-2 flex gap-1">
                {[0, ...costs].map((value) => (
                  <button
                    type="button"
                    className="collab-cost"
                    key={value}
                    aria-pressed={cost === value}
                    onClick={() => setCost(value)}
                  >
                    {value ? value + '费' : '全部'}
                  </button>
                ))}
              </fieldset>
              {picks.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {picks.map((id) => (
                    <button
                      type="button"
                      key={id}
                      className="collab-action collab-clue"
                      aria-label={'移除线索：' + byId.get(id)!.name}
                      onClick={() =>
                        select(picks.filter((picked) => picked !== id))
                      }
                    >
                      <Check size={12} /> {byId.get(id)!.name} <X size={11} />
                    </button>
                  ))}
                </div>
              )}
              <fieldset
                className="collab-options"
                aria-label="选择已知合奏弈子"
              >
                {options.map((champion) => (
                  <button
                    type="button"
                    key={champion.id}
                    className="collab-unit"
                    aria-label={champion.name}
                    title={champion.name}
                    onClick={() => select([...picks, champion.id])}
                  >
                    <StaticImage
                      src={'.' + champion.image}
                      alt=""
                      width={38}
                      height={38}
                      data-cost={champion.cost}
                    />
                    <span>{champion.name}</span>
                  </button>
                ))}
                {!options.length && (
                  <p className="col-span-full py-3 text-center text-xs text-[#a0b0a6]">
                    没有匹配的弈子
                  </p>
                )}
              </fieldset>
              <output className="mt-2 block text-xs text-[#a6b8ac]">
                {picks.length
                  ? '已按所选成员计算 · 剩余 ' + matches.length + ' 组'
                  : '从本局任意一名合奏弈子开始'}
              </output>
              {picks.length > 0 && (
                <div className="collab-matches" aria-label="可直接选用的组合">
                  {matches.map((group) => (
                    <button
                      type="button"
                      key={group.join(',')}
                      onClick={() => select(group)}
                    >
                      <span>
                        {group.map((id) => byId.get(id)!.name).join(' · ')}
                      </span>
                      <ChevronRight size={15} aria-hidden="true" />
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
