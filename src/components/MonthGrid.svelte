<script lang="ts">
  import { app } from '../lib/store.svelte';
  import { addDays, addMonths, formatMonth, monthStart, weekday, WEEKDAY_SHORT } from '../lib/dates';
  import { isScheduled } from '../lib/logic';
  import type { DateStr, Habit } from '../lib/types';

  let { habit, onpick }: { habit: Habit; onpick: (d: DateStr) => void } = $props();

  let month = $state(monthStart(app.today));

  type Cell = { date: DateStr; day: number; cls: string; note: boolean; clickable: boolean; label: string } | null;

  const cells = $derived.by((): Cell[] => {
    const cis = app.cis(habit.id);
    const out: Cell[] = Array(weekday(month)).fill(null);
    const next = addMonths(month, 1);
    for (let d = month; d < next; d = addDays(d, 1)) {
      const ci = cis.get(d);
      let cls = 'off';
      let label = 'not scheduled';
      if (d > app.today) [cls, label] = ['future', 'future'];
      else if (d < habit.startDate) [cls, label] = ['before', 'before start'];
      else if (habit.kind === 'break') {
        if (ci?.status === 'slip') [cls, label] = ['slip', 'slipped'];
        else if (isScheduled(habit, d)) [cls, label] = ['done', 'avoided'];
      } else if (ci?.status === 'done') [cls, label] = ['done', 'done'];
      else if (ci?.status === 'twoMinute') [cls, label] = ['two', 'two-minute version'];
      else if (habit.frequency.type !== 'perWeek' && isScheduled(habit, d))
        [cls, label] = d === app.today ? ['open', 'to do'] : ['miss', 'missed'];
      out.push({
        date: d,
        day: Number(d.slice(8)),
        cls,
        label,
        note: !!ci?.note,
        clickable: d <= app.today && d >= habit.startDate,
      });
    }
    return out;
  });
</script>

<div class="head row">
  <button class="icon" onclick={() => (month = addMonths(month, -1))} aria-label="Previous month">‹</button>
  <span class="spacer title">{formatMonth(month)}</span>
  <button
    class="icon"
    onclick={() => (month = addMonths(month, 1))}
    disabled={month >= monthStart(app.today)}
    aria-label="Next month">›</button
  >
</div>
<div class="grid">
  {#each WEEKDAY_SHORT as w (w)}<span class="wd">{w[0]}</span>{/each}
  {#each cells as c, i (c?.date ?? `pad${i}`)}
    {#if c}
      <button
        class="cell {c.cls}"
        class:today={c.date === app.today}
        disabled={!c.clickable}
        onclick={() => onpick(c.date)}
        aria-label={`${c.date}: ${c.label}`}
      >
        {c.day}
        {#if c.note}<i class="dot"></i>{/if}
      </button>
    {:else}
      <span></span>
    {/if}
  {/each}
</div>
<div class="legend small muted">
  {#if habit.kind === 'build'}
    <span><i class="sw done"></i>done</span>
    {#if habit.twoMinute}<span><i class="sw two"></i>two-minute</span>{/if}
    {#if habit.frequency.type !== 'perWeek'}<span><i class="sw miss"></i>missed</span>{/if}
  {:else}
    <span><i class="sw done"></i>avoided</span><span><i class="sw slip"></i>slipped</span>
  {/if}
  <span><i class="dot inline"></i>note</span>
</div>

<style>
  .head .title { text-align: center; font-weight: 600; }
  .grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 5px; margin-top: 6px; }
  .wd { text-align: center; font-size: 0.75rem; color: var(--muted); }
  .cell {
    aspect-ratio: 1;
    padding: 0;
    border-radius: 9px;
    font-size: 0.85rem;
    position: relative;
    border: 1px solid var(--line);
    background: var(--card);
  }
  .cell:disabled { opacity: 1; }
  .cell.done { background: var(--accent); color: var(--accent-text); border-color: var(--accent); font-weight: 600; }
  .cell.two { background: linear-gradient(135deg, var(--accent) 50%, var(--accent-soft) 50%); color: var(--accent-text); border-color: var(--accent); font-weight: 600; }
  .cell.miss { border: 1.5px dashed var(--warn); color: var(--warn); }
  .cell.slip { background: var(--bad); color: #fff; border-color: var(--bad); font-weight: 600; }
  .cell.open { border: 1.5px solid var(--accent); }
  .cell.off { background: transparent; color: var(--muted); }
  .cell.future, .cell.before { background: transparent; border-color: transparent; color: var(--muted); opacity: 0.45; }
  .cell.today { box-shadow: 0 0 0 2px var(--text); }
  .dot { position: absolute; bottom: 3px; left: 50%; translate: -50% 0; width: 5px; height: 5px; border-radius: 50%; background: currentColor; }
  .dot.inline { position: static; translate: none; display: inline-block; background: var(--muted); margin-right: 4px; }
  .legend { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 10px; }
  .sw { display: inline-block; width: 11px; height: 11px; border-radius: 3px; margin-right: 4px; vertical-align: -1px; }
  .sw.done { background: var(--accent); }
  .sw.two { background: linear-gradient(135deg, var(--accent) 50%, var(--accent-soft) 50%); }
  .sw.miss { border: 1.5px dashed var(--warn); }
  .sw.slip { background: var(--bad); }
</style>
