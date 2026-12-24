import { useState } from 'react';
import axios from 'axios';

function ApplicationForm() {
  const [form, setForm] = useState({
    company: '',
    role: '',
    status: 'Applied',
    appliedDate: '',
    followUpDate: null,
    notes: '',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = {
        company: form.company,
        role: form.role,
        status: form.status,
        appliedDate: form.appliedDate ? new Date(form.appliedDate).toISOString().split('T')[0] : null,
        followUpDate: form.followUpDate ? new Date(form.followUpDate).toISOString().split('T')[0] : null,
        notes: form.notes,
      };
      await axios.post('/api/applications', data);
      alert('Application added successfully!');
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input name="company" placeholder="Company" required />
      <input name="role" placeholder="Role" required />
      <select name="status" defaultValue="Applied">
        <option value="Applied">Applied</option>
        <option value="Interview">Interview</option>
        <option value="Offer">Offer</option>
        <option value="Rejected">Rejected</option>
      </select>
      <input name="appliedDate" type="date" required />
      <input name="followUpDate" type="date" />
      <textarea name="notes" placeholder="Notes" rows="3"></textarea>
      <button type="submit">Add Job</button>
    </form>
  );
}

export default ApplicationForm;