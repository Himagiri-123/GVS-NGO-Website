import React, { useCallback, useEffect, useState } from 'react';
import API_URL from '../../config/api';
import DetailModal from '../DetailModal';
import PagedTable from '../PagedTable';
import Loader from '../Loader/Loader';

const KEY = 'gvsPublicStaff';
const cached = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };

const Table = ({ name, people, onView }) => (
  <section className="sd-village">
    <h2>{name}</h2>
    <PagedTable heads={['S.No', 'Full Name', 'Details']} rows={people} render={(p, no) => (
      <tr key={p._id}><td>{no}</td><td>{p.name}</td><td><button type="button" onClick={() => onView(p)}>View More</button></td></tr>
    )} />
  </section>
);

const StaffDirectory = ({ title, categories }) => {
  const [staff, setStaff] = useState(cached);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [mandal, setMandal] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setFailed(false);
    try {
      const res = await fetch(`${API_URL}/api/staff`);
      if (!res.ok) throw new Error('Request failed');
      const data = (await res.json()).map(({ phone, email, ...rest }) => rest);
      setStaff(data);
      try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* storage full */ }
    } catch { setFailed(true); }
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  const [person, setPerson] = useState(null);
  const inPage = staff.filter((s) => s.status === 'active' && categories.includes(s.category));
  const mandalOf = (s) => s.mandal || 'Other';
  const mandals = [...new Set(inPage.map(mandalOf))].sort();
  const active = mandals.includes(mandal) ? mandal : mandals[0];
  const labels = { Coordinator: 'Coordinators', 'Computer Teacher': 'Computer Faculty', 'VVK Instructor': 'VVK Instructors', 'Govt Teacher': 'Govt Teachers', Caretaker: 'Caretakers' };

  return (
    <div className="sd">
      <h1>{title}</h1>
      {failed && <div className="sd-notice">Connection delayed. <button type="button" onClick={load}>Retry</button></div>}
      {loading && <Loader />}
      {loading && !staff.length && [1, 2, 3, 4].map((i) => <div className="sd-skeleton" key={i} />)}
      <div className="staff-tabs">
        {mandals.map((m) => <button type="button" key={m} className={m === active ? 'on' : ''} onClick={() => setMandal(m)}>{m}</button>)}
      </div>
      <div className="sd-grid">
      {categories.map((c) => {
        const people = inPage.filter((s) => s.category === c && mandalOf(s) === active);
        return people.length > 0 && <Table key={`${active}-${c}`} name={labels[c]} people={people} onView={setPerson} />;
      })}
      </div>
      {!loading && !failed && !inPage.length && <p className="sd-notice">Data will be updated soon</p>}
      {person && (
        <DetailModal
          title={person.name}
          photo={person.showPhotoOnCert !== false && person.photoUrl}
          rows={[['Position', person.role], ['Mandal', person.mandal], ['Village', person.village], ['Qualification', person.qualification], ['Experience', person.experience]]}
          onClose={() => setPerson(null)}
        />
      )}
    </div>
  );
};

export default StaffDirectory;
