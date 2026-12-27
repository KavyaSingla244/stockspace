import { styles } from './analyticsStyles';

export function PeriodSelector({ days, setDays }) {
  return (
    <div style={styles.periodSelector}>
      <label style={styles.periodLabel}>Period:</label>
      <select value={days} onChange={e => setDays(Number(e.target.value))} style={styles.select}>
        {[
          { value: 7,   label: 'Last 7 days' },
          { value: 14,  label: 'Last 14 days' },
          { value: 30,  label: 'Last 30 days' },
          { value: 60,  label: 'Last 60 days' },
          { value: 90,  label: 'Last 90 days' },
          { value: 180, label: 'Last 6 months' },
          { value: 365, label: 'Last 1 year' },
          { value: 0,   label: 'All time' },
        ].map(opt => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </div>
  );
}
