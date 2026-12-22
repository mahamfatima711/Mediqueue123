import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid,
} from "recharts";

const palette = ["#374151", "#6B7280", "#9CA3AF", "#1F2937", "#4B5563", "#111827"];

export const BarChartCard = ({ data = [], xKey, bars = [], height = 240 }) => (
  <div style={{ height }}>
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
        <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: "#6B7280" }} />
        <YAxis tick={{ fontSize: 11, fill: "#6B7280" }} />
        <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #E5E7EB", fontSize: 12 }} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        {bars.map((bar, index) => (
          <Bar key={bar.key} dataKey={bar.key} name={bar.label} fill={palette[index % palette.length]} radius={[3, 3, 0, 0]} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  </div>
);

export const LineChartCard = ({ data = [], xKey, lines = [], height = 240 }) => (
  <div style={{ height }}>
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
        <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: "#6B7280" }} />
        <YAxis tick={{ fontSize: 11, fill: "#6B7280" }} />
        <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #E5E7EB", fontSize: 12 }} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        {lines.map((line, index) => (
          <Line key={line.key} type="monotone" dataKey={line.key} name={line.label} stroke={palette[index % palette.length]} strokeWidth={2} dot={false} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  </div>
);

export const DonutChartCard = ({ data = [], nameKey = "name", valueKey = "value", height = 240 }) => (
  <div style={{ height }}>
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={data} dataKey={valueKey} nameKey={nameKey} innerRadius={55} outerRadius={85} paddingAngle={2}>
          {data.map((entry, index) => (
            <Cell key={entry.name || index} fill={palette[index % palette.length]} />
          ))}
        </Pie>
        <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #E5E7EB", fontSize: 12 }} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
      </PieChart>
    </ResponsiveContainer>
  </div>
);
