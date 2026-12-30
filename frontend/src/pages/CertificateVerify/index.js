import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import API_URL from '../../config/api';

// This page is what opens when someone scans the QR code printed on a
// Kalam Dreams certificate. It looks the student up by their unique
// certificateSerialNo (encoded in the QR code) and shows a simple,
// unambiguous "Verified" or "Not Found" result — no typing required.
const CertificateVerify = () => {
  const { certId } = useParams();
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const fetchStudent = async () => {
      try {
        const res = await fetch(`${API_URL}/api/students/certificate/${encodeURIComponent(certId)}`);
        if (res.ok) {
          const data = await res.json();
          setStudent(data);
        } else {
          setNotFound(true);
        }
      } catch (err) {
        setNotFound(true);
      }
      setLoading(false);
    };
    fetchStudent();
  }, [certId]);

  return (
    <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '30px 15px', background: '#f4f7f4' }}>
      <div style={{ maxWidth: '480px', width: '100%', background: 'white', borderRadius: '15px', boxShadow: '0 10px 30px rgba(0,0,0,0.12)', padding: '35px 30px', textAlign: 'center' }}>

        <div style={{ marginBottom: '15px' }}>
          <i className="fas fa-graduation-cap" style={{ fontSize: '2.2rem', color: '#1b5e20' }}></i>
        </div>
        <h2 style={{ color: '#1b5e20', margin: '0 0 5px' }}>Grameena Vikas Sangham</h2>
        <p style={{ color: '#777', margin: '0 0 25px', fontSize: '0.9rem' }}>Kalam Dreams Computer Coaching Center</p>

        {loading && (
          <p style={{ color: '#555' }}>Checking certificate...</p>
        )}

        {!loading && notFound && (
          <div>
            <div style={{ fontSize: '2.5rem', color: '#e53935', marginBottom: '10px' }}>
              <i className="fas fa-times-circle"></i>
            </div>
            <h3 style={{ color: '#e53935', margin: '0 0 10px' }}>Certificate Not Found</h3>
            <p style={{ color: '#555' }}>
              This certificate ID could not be verified. If you believe this is a mistake, please contact GVS directly.
            </p>
          </div>
        )}

        {!loading && student && (
          <div>
            <div style={{ fontSize: '2.5rem', color: '#2e7d32', marginBottom: '10px' }}>
              <i className="fas fa-check-circle"></i>
            </div>
            <h3 style={{ color: '#2e7d32', margin: '0 0 5px' }}>Verified ✓ Authentic Certificate</h3>
            <p style={{ color: '#777', fontSize: '0.85rem', marginBottom: '25px' }}>
              Issued by Grameena Vikas Sangham's Kalam Dreams Computer Coaching Center
            </p>

            <div style={{ textAlign: 'left', background: '#f9f9f9', borderRadius: '10px', padding: '20px', border: '1px solid #eee' }}>
              <Row label="Certificate No." value={student.certificateSerialNo} />
              <Row label="Student Name" value={student.name} />
              <Row label="Father's Name" value={student.fatherName} />
              <Row label="Batch Number" value={student.batchNumber} />
              <Row label="Course" value={student.courseName} />
              <Row label="Duration" value={`${student.joinDate} to ${student.endDate}`} />
              <Row label="Grade" value={student.grade} last />
            </div>
          </div>
        )}

        <div style={{ marginTop: '30px' }}>
          <Link to="/" style={{ color: '#1b5e20', fontWeight: 'bold', textDecoration: 'none' }}>
            <i className="fas fa-home"></i> Back to GVS Home
          </Link>
        </div>
      </div>
    </div>
  );
};

const Row = ({ label, value, last }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: last ? 'none' : '1px solid #eee' }}>
    <span style={{ color: '#777', fontSize: '0.9rem' }}>{label}</span>
    <span style={{ color: '#1b1b1b', fontWeight: 'bold', fontSize: '0.9rem', textAlign: 'right', marginLeft: '10px' }}>{value || '-'}</span>
  </div>
);

export default CertificateVerify;
