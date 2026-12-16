import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const INK = 'var(--color-ink)';
const TICK = { fill: 'var(--color-muted)', fontSize: 13 };

// The date has no time, so show it in UTC. Otherwise it can move back a day.
const formatDay = (date) =>
  new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });

const DAY_MS = 24 * 60 * 60 * 1000;

/** The backend only sends days that had tickets. Add the others as 0, so gaps aren't hidden. */
function fillEmptyDays(data) {
  const ticketsByDay = new Map(data.map(({ name, tickets }) => [name, tickets]));
  const last = Date.parse(data.at(-1).name);
  const days = [];
  for (let time = Date.parse(data[0].name); time <= last; time += DAY_MS) {
    const name = new Date(time).toISOString().slice(0, 10);
    days.push({ name, tickets: ticketsByDay.get(name) ?? 0 });
  }
  return days;
}

/** Tickets per day. Needs at least one day. @param {{ name: string, tickets: number }[]} data */
export default function VolumeChart({ data }) {
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={fillEmptyDays(data)} margin={{ top: 8, right: 24, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--color-rule)" />
          <XAxis dataKey="name" tickFormatter={formatDay} tick={TICK} tickLine={false} axisLine={{ stroke: INK }} minTickGap={24} />
          <YAxis allowDecimals={false} width={32} tick={TICK} tickLine={false} axisLine={false} />
          <Tooltip
            labelFormatter={formatDay}
            contentStyle={{ border: `1px solid ${INK}`, borderRadius: 0, color: INK }}
            itemStyle={{ color: INK }}
          />
          <Line dataKey="tickets" name="Tickets" type="linear" stroke={INK} strokeWidth={2} dot={{ r: 4, fill: INK }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
