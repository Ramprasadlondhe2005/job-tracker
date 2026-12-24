import { useState, useEffect } from 'react';
import { getStats } from '../api.js';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const data = await getStats();
      setStats(data);
    } catch (err) {
      console.error(err);
      setError('Failed to load stats');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <p>Loading dashboard...</p>;
  if (error) return <p style={{ color: 'red' }}>{error}</p>;
  if (!stats) return null;

  return (
    <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
      <div style={{ textAlign: 'center' }}>Total Applications: {stats.total}</div>
      <div style={{ textAlign: 'center' }}>By Status:</div>
      {Object.entries(stats.byStatus).map(([s, c]) => (
        <div key={s} style={{ marginTop: '16px' }}>{s}: {c}</div>
      ))}
      <div style={{ textAlign: 'center' }}>Overdue Rows: {stats.overdue}</div>
    </div>
  );
}