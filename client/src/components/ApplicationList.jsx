import { useEffect, useState } from 'react';
import { getApplications } from '../api.js';

export default function ApplicationList() {
  const [apps, setApps] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadApplications();
  }, [keyword, statusFilter]);

  const loadApplications = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getApplications({ q: keyword, status: statusFilter });
      setApps(data);
    } catch (err) {
      setError(err.message || 'Failed to load applications');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (confirm('Delete this application?')) {
      try {
        await deleteApplication(id);
        loadApplications();
      } catch (err) {
        setError(err.message || 'Delete failed');
      }
    }
  };

  return (
    <section>
      <input
        placeholder="Search by company or role…"
        value={keyword}
        onChange={e => setKeyword(e.target.value)}
        style={{ padding: '6px', width: '200px', marginBottom: '8px' }}
      />
      <select
        value={statusFilter}
        onChange={e => setStatusFilter(e.target.value)}
        style={{ padding: '6px', marginBottom: '8px' }}
      >
        <option value="">All Statuses</option>
        <option value="Applied">Applied</option>
        <option value="Interview">Interview</option>
        <option value="Offer">Offer</option>
        <option value="Rejected">Rejected</option>
      </select>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      {loading && <p>Loading…</p>}
      <ul>
        {apps && apps.length > 0 ? (
          apps.map(item => {
            const isOverdue = item.followUpDate && new Date(item.followUpDate) < new Date();
            const overdueStyle = isOverdue ? { color: 'red', fontWeight: 'bold' } : null;
            return (
              <li key={item._id} style={overdueStyle}>
                <strong>{item.company}</strong> — Role: {item.role}
                | Status: {item.Status}
                | Applied: {item.appliedDate ? new Date(item.appliedDate).toLocaleDateString() : '—'}
                | Follow-up: {item.followUpDate ? new Date(item.followUpDate).toLocaleDateString() : '—'}
                | Notes: {item.notes}
                <button onClick={() => handleDelete(item._id)} style={{ marginLeft: '12px', cursor: 'pointer' }}>Delete</button>
              </li>
            );
          })
        ) : (
          <li>No applications found.</li>
        )}
      </ul>
    </section>
  );
}
