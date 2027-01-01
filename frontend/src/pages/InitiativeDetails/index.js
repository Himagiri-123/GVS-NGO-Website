import Loader from '../../components/Loader/Loader';
import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import GalleryPagination from '../../components/GalleryPagination';
import TablePagination from '../../components/TablePagination';
import Swal from 'sweetalert2'; 
import QRCode from 'qrcode';
import './index.css';
import API_URL from '../../config/api';
import optimizeImage from '../../config/optimizeImage';

const InitiativeDetails = () => {
  const { slug } = useParams(); 
  const navigate = useNavigate();
  const location = useLocation();
  const [selectedImage, setSelectedImage] = useState(null); 
  
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [tablePage, setTablePage] = useState(1);
  const [galleryPage, setGalleryPage] = useState(1);
  const rowsPerPage = 10;
  const photosPerPage = 6; 

  const [verifyName, setVerifyName] = useState('');
  const [verifyFatherName, setVerifyFatherName] = useState('');
  const [verifySearchKey, setVerifySearchKey] = useState(''); 
  const [verifyBatchNumber, setVerifyBatchNumber] = useState('');
  const [verifiedStudent, setVerifiedStudent] = useState(null);
  const [verifyError, setVerifyError] = useState('');
  const [qrVerified, setQrVerified] = useState(false); // true when opened via QR code scan
  const [qrDataUrl, setQrDataUrl] = useState(''); // the QR code image shown on the certificate itself

  // The certificate is a FIXED 1000x750 (4:3) design — this is what's scaled
  // via transform to fit any screen, so text always wraps onto exactly the
  // same lines on mobile, tablet, or laptop (matching the Experience
  // Certificate's proven, bug-free architecture).
  const certOuterRef = useRef(null);
  const certRef = useRef(null);
  const [scale, setScale] = useState(1);
  const CERT_BASE_WIDTH = 1000;

  useEffect(() => {
    if (!certOuterRef.current) return;
    const outer = certOuterRef.current;
    const updateScale = () => {
      const availableWidth = outer.offsetWidth;
      if (availableWidth > 0) setScale(availableWidth / CERT_BASE_WIDTH);
    };
    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(outer);
    window.addEventListener('resize', updateScale);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateScale);
    };
  }, [verifiedStudent]);

  useEffect(() => {
    const fetchInitiativeData = async () => {
      try {
        const response = await fetch(`${API_URL}/api/initiatives/${slug}`);
        if (!response.ok) throw new Error("Failed to fetch data");
        const result = await response.json();
        setData(result);
        setLoading(false);
      } catch (err) {
        setError(err.message);
        setLoading(false);
      }
    };
    fetchInitiativeData();
  }, [slug]);

  // If the page was opened via a certificate's QR code (?cert=SERIALNO),
  // fetch and show that certificate directly — no need to re-enter name/father.
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const certParam = params.get('cert');
    if (certParam) {
      const fetchByQr = async () => {
        try {
          const res = await fetch(`${API_URL}/api/students/certificate/${encodeURIComponent(certParam)}`);
          if (res.ok) {
            const student = await res.json();
            setVerifiedStudent(student);
            setQrVerified(true);
          } else {
            setVerifyError('This QR code does not match any certificate in our records.');
          }
        } catch (err) {
          setVerifyError('Server error while verifying. Please try again.');
        }
      };
      fetchByQr();
    }
  }, [location.search]);

  // Each certificate gets its own unique QR code. Scanning it opens this same
  // page with ?cert=<serial-number> so anyone can instantly see it's genuine.
  useEffect(() => {
    if (verifiedStudent?.certificateSerialNo) {
      const verifyUrl = `${window.location.origin}/initiative/skill-development?cert=${encodeURIComponent(verifiedStudent.certificateSerialNo)}`;
      QRCode.toDataURL(verifyUrl, { width: 300, margin: 1 })
        .then(setQrDataUrl)
        .catch(() => setQrDataUrl(''));
    }
  }, [verifiedStudent]);

  // Converts a "YYYY-MM-DD" date into "28-01-2026" style (day-month-year, all numbers so it fits the blank)
  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr; // fallback: show as-is if it isn't a normal date
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  };

  const handleVerify = async () => {
    if(!verifyName || !verifyFatherName || !verifySearchKey) {
      return setVerifyError('Please enter Name, Father Name, and Phone/Certificate No.');
    }
    setVerifyError(''); 
    setVerifiedStudent(null);
    
    try {
      const res = await fetch(`${API_URL}/api/students/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ searchKey: verifySearchKey.trim(), batchNumber: verifyBatchNumber.trim() })
      });

      if (res.ok) {
        const student = await res.json();
        const norm = (v) => (v || '').toLowerCase().replace(/\s+/g, ' ').trim();
        if (norm(student.name) === norm(verifyName) && norm(student.fatherName) === norm(verifyFatherName)) {
            setVerifiedStudent(student);
            setQrVerified(false);
            
            Swal.fire({
              icon: 'success',
              title: 'Authentic Certificate!',
              text: 'Details verified. Scroll down to see your official certificate.',
              timer: 3000,
              showConfirmButton: false
            });
        } else {
            setVerifyError('Details found, but Student Name or Father Name does not match exactly. Check spelling.');
        }
      } else {
        setVerifyError('No valid certificate found for this Phone or Serial Number.');
      }
    } catch(err) { 
      setVerifyError('Server error while verifying. Please try again.'); 
    }
  };

  const handleDownloadCertificate = () => {
    if (!certRef.current) return;
    const sheet = certRef.current;
    const originalTransform = sheet.style.transform;
    // Render at true 1000x750 size for the capture (undo the on-screen scale-down),
    // so the exported image exactly matches the certificate with no blank space.
    sheet.style.transform = 'none';
    const fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    fontsReady.then(() => import('html2canvas')).then(({ default: html2canvas }) => {
      html2canvas(sheet, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#fdf6ee',
        width: 1000,
        height: 750
      }).then(canvas => {
        sheet.style.transform = originalTransform;
        const link = document.createElement('a');
        link.download = `${verifiedStudent.name}_Kalam_Dreams_Certificate.jpg`;
        link.href = canvas.toDataURL('image/jpeg', 0.95);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      });
    }).catch(() => {
      sheet.style.transform = originalTransform;
      Swal.fire('Error', 'Could not generate the certificate image. Please try again.', 'error');
    });
  };

  if (loading) return <div className="sd"><Loader />{[1, 2, 3].map((i) => <div className="sd-skeleton" key={i} />)}</div>;
  if (error || !data) return <div className="error-screen" style={{textAlign: "center", marginTop: "100px", color: "red"}}><h2>{error || "Initiative not found"}</h2></div>;

  const activeBatchRows = data.tableRows?.filter(r => r.status !== 'inactive') || [];
  const currentTableRows = data.layout === "paginated" ? activeBatchRows.slice((tablePage - 1) * rowsPerPage, tablePage * rowsPerPage) : [];
  const currentPhotos = data.layout === "paginated" ? (data.photos || []).slice((galleryPage - 1) * photosPerPage, galleryPage * photosPerPage) : [];
  const totalTablePages = data.layout === "paginated" ? Math.max(1, Math.ceil(activeBatchRows.length / rowsPerPage)) : 1;
  const totalGalleryPages = data.layout === "paginated" ? Math.max(1, Math.ceil((data.photos?.length || 0) / photosPerPage)) : 1;
  const tablePageNumbers = []; for (let i = 1; i <= totalTablePages; i++) tablePageNumbers.push(i);
  const galleryPageNumbers = []; for (let i = 1; i <= totalGalleryPages; i++) galleryPageNumbers.push(i);
  const activeLeftRows = data.leftSide?.rows?.filter(r => r.status !== 'inactive') || [];
  const activeRightRows = data.rightSide?.rows?.filter(r => r.status !== 'inactive') || [];
  const activeCourseRows = data.courseTableRows?.filter(r => r.status !== 'inactive') || [];

  return (
    <div className="initiative-details-page">
      
      <div className="id-top-bar">
        <div className="id-top-left-icons">
          <button onClick={() => navigate(-1)} className="icon-btn" title="Back"><i className="fas fa-arrow-left"></i></button>
          <Link to="/" className="icon-btn" title="Home"><i className="fas fa-home"></i></Link>
        </div>
        
        {slug === 'skill-development' && (
          <div className="id-top-right-btn">
            <button className="kalam-apply-glass-btn" onClick={() => navigate('/apply-kalam-dreams')}>
              <i className="fas fa-laptop-code"></i> Apply for Computer Class
            </button>
          </div>
        )}
      </div>

      <div className="details-header">
        <div className="header-icon"><i className={data.icon}></i></div>
        <h1>{data.title}</h1>
        <p>{data.description}</p>
      </div>

      <div className="details-container">

        {slug === 'skill-development' && (
          <div style={{ background: '#f1f8e9', padding: '30px', borderRadius: '15px', border: '2px solid #81c784', marginBottom: '40px', textAlign: 'center', boxShadow: '0 4px 15px rgba(0,0,0,0.05)' }}>
            <h2 style={{ color: '#1b5e20', marginTop: 0 }}><i className="fas fa-certificate"></i> Verify & Download Certificate</h2>
            <p style={{ color: '#555', marginBottom: '20px' }}>Enter the exact details to verify the authenticity of the Kalam Dreams Computer Center certificate.</p>
            
            <div style={{ display: 'flex', justifyContent: 'center', gap: '15px', flexWrap: 'wrap', marginBottom: '20px' }}>
              <input type="text" placeholder="Student Name" value={verifyName} onChange={e => setVerifyName(e.target.value)} style={{ padding: '12px', width: '200px', borderRadius: '5px', border: '1px solid #ccc' }} />
              <input type="text" placeholder="Father's Name" value={verifyFatherName} onChange={e => setVerifyFatherName(e.target.value)} style={{ padding: '12px', width: '200px', borderRadius: '5px', border: '1px solid #ccc' }} />
              <input type="text" placeholder="Phone No OR Cert. ID" value={verifySearchKey} onChange={e => setVerifySearchKey(e.target.value)} style={{ padding: '12px', width: '200px', borderRadius: '5px', border: '1px solid #ccc' }} title="Ex: GVS-KDC-000001 or 9876543210" />
              <input type="text" placeholder="Batch No. (if joined twice)" value={verifyBatchNumber} onChange={e => setVerifyBatchNumber(e.target.value)} style={{ padding: '12px', width: '200px', borderRadius: '5px', border: '1px solid #ccc' }} title="Optional — only needed if the same student has more than one certificate" />
              <button data-verify onClick={handleVerify} style={{ background: '#d94f00', color: 'white', border: 'none', padding: '12px 25px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>
                Verify Now
              </button>
            </div>
            <p style={{ color: '#888', fontSize: '0.85rem', marginTop: '-10px' }}>Batch No. is optional — fill it in only if you have joined the course more than once.</p>
            
            {verifyError && <div style={{ color: '#d32f2f', fontWeight: 'bold', background: '#ffebee', padding: '10px', borderRadius: '5px', display: 'inline-block' }}>{verifyError}</div>}
            
            {/* Live certificate preview */}
            {verifiedStudent && (
              <div style={{ marginTop: '30px', borderTop: '2px dashed #ccc', paddingTop: '30px' }}>
                <h3 style={{ color: '#4caf50', marginBottom: '20px' }}><i className="fas fa-eye"></i> Official Certificate Preview</h3>

                <div style={{ background: '#e8f5e9', border: '1px solid #a5d6a7', color: '#1b5e20', padding: '10px 20px', borderRadius: '8px', display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '15px', fontWeight: 'bold' }}>
                  <i className="fas fa-check-circle" style={{ color: '#2e7d32' }}></i> Verified — Genuine GVS Certificate
                </div>
                <br />

                <div className="kdc-cert-outer" ref={certOuterRef}>
                  <div ref={certRef} className="kdc-cert-sheet" style={{ transform: `scale(${scale})` }}>
                    <div className="kdc-cert-bg-photo" style={{ backgroundImage: `url(${process.env.PUBLIC_URL}/images/ngo-building.jpg)` }}></div>
                    <img className="kdc-cert-logo-watermark" src="/images/logo.png" alt="" />

                    <div className="kdc-cert-border">
                      <div className="kdc-cert-border-line2"></div>
                      <div className="kdc-cert-topinfo">
                        <div>Certificate No: {verifiedStudent.certificateSerialNo}</div>
                        <div>Batch No : {verifiedStudent.batchNumber}</div>
                      </div>

                      <img className="kdc-cert-logo" src="/images/logo.png" alt="GVS Logo" />
                      <div className="kdc-cert-orgname">Grameena Vikas Sangham</div>
                      <div className="kdc-cert-orgaddr">Kalam Dreams Computer Coaching Center, Ghanasara Village, Bhamini Mandal, Parvathipuram Manyam Dist, Andhra Pradesh - 532455</div>
                      <div className="kdc-cert-regd">Regd No 549 / 2008 &nbsp;|&nbsp; Student ID: {verifiedStudent.studentId || 'N/A'}</div>

                      <div className="kdc-cert-title">
                        <span>❖</span> Certificate of Completion <span>❖</span>
                      </div>

                      <div className="kdc-cert-body">
                        This is to certify that <strong>{verifiedStudent.name}</strong>, {verifiedStudent.gender === 'Female' ? 'D/o' : 'S/o'} {verifiedStudent.fatherName || 'N/A'},
                        resident of <strong>{verifiedStudent.village || 'N/A'} village</strong>, has successfully completed the{' '}
                        <strong>{verifiedStudent.courseName || 'MS-OFFICE & INTERNET'}</strong> course
                        conducted by <strong>Grameena Vikas Sangham — Kalam Dreams Computer Coaching Center</strong>,{' '}
                        <strong>from {formatDate(verifiedStudent.joinDate)} to {formatDate(verifiedStudent.endDate)}</strong>,
                        and has secured <strong>{verifiedStudent.grade}</strong> grade in the final assessment.
                        We place on record our appreciation for the sincere effort, discipline, and dedication
                        shown throughout the training period, and wish continued success in all future endeavors.
                      </div>

                      <div className="kdc-cert-details-line">
                        Course : <strong>{verifiedStudent.courseName || 'MS-OFFICE & INTERNET'}</strong> &nbsp;|&nbsp; Grade : <strong>{verifiedStudent.grade}</strong>
                      </div>

                      <div className="kdc-cert-signatures">
                        <div className="kdc-sign-block">
                          <img src="/signatures/eswara-rao-sign.png" alt="Signature" className="kdc-sign-img" />
                          <div className="kdc-sign-line"></div>
                          <div>Dr. M. Eswara Rao</div>
                          <small>Secretary</small>
                        </div>
                        {qrDataUrl && (
                          <div className="kdc-qr-block">
                            <img src={qrDataUrl} alt="Scan to verify" />
                            <small>Scan &amp; Verify</small>
                            <small className="kdc-qr-url">gvs-ngo-website.vercel.app</small>
                          </div>
                        )}
                        <div className="kdc-sign-block">
                          <div className="kdc-seal-space"></div>
                          <img src="/signatures/gudla-satyarao-sign.png" alt="Signature" className="kdc-sign-img" />
                          <div className="kdc-sign-line"></div>
                          <div>Gudla SatyaRao</div>
                          <small>President</small>
                        </div>
                      </div>

                      <div className="kdc-cert-footer">
                        <span>This is a system-generated certificate. Physical signature is not mandatory if electronically verified via the QR code.</span>
                        <span>grameenavikassangamsrikakulam@gmail.com &nbsp;|&nbsp; gvs-ngo-website.vercel.app</span>
                      </div>
                    </div>
                  </div>
                </div>

                <button onClick={handleDownloadCertificate} style={{ marginTop: '30px', background: '#1b5e20', color: 'white', border: 'none', padding: '15px 30px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold', fontSize: '1.2rem', boxShadow: '0 4px 10px rgba(27,94,32,0.3)' }}>
                  <i className="fas fa-download"></i> Download High-Quality Certificate
                </button>
              </div>
            )}
          </div>
        )}

        {data.layout === "split" && (
          <div className="split-layout-container">
            <div className="split-half">
              <div className="table-section">
                <h2>{data.leftSide?.mandal}</h2>
                <div className="table-responsive">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>S.No</th>
                        {data.leftSide?.headers?.map((h, i) => <th key={i}>{h}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {activeLeftRows.map((r, i) => (
                        <tr key={i}>
                          <td style={{ fontWeight: 'bold' }}>{i + 1}</td>
                          {data.leftSide?.headers?.map((_, j) => <td key={j}>{r[`col${j+1}`]}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="gallery-section">
                <h3>Gallery</h3>
                <div className="gallery-grid-3">
                  {data.leftSide?.photos?.map((photo, index) => (
                    <div className="gallery-card" key={index} onClick={() => setSelectedImage(photo.url)}>
                      <img src={optimizeImage(photo.url, { width: 600 })} alt={photo.village} loading="lazy" />
                      <div className="gallery-caption"><i className="fas fa-map-marker-alt"></i> {photo.village}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="split-half">
              <div className="table-section">
                <h2>{data.rightSide?.mandal}</h2>
                <div className="table-responsive">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>S.No</th>
                        {data.rightSide?.headers?.map((h, i) => <th key={i}>{h}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {activeRightRows.map((r, i) => (
                        <tr key={i}>
                          <td style={{ fontWeight: 'bold' }}>{i + 1}</td>
                          {data.rightSide?.headers?.map((_, j) => <td key={j}>{r[`col${j+1}`]}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="gallery-section">
                <h3>Gallery</h3>
                <div className="gallery-grid-3">
                  {data.rightSide?.photos?.map((photo, index) => (
                    <div className="gallery-card" key={index} onClick={() => setSelectedImage(photo.url)}>
                      <img src={optimizeImage(photo.url, { width: 600 })} alt={photo.village} loading="lazy" />
                      <div className="gallery-caption"><i className="fas fa-map-marker-alt"></i> {photo.village}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {data.layout === "paginated" && (
          <>
            {slug === 'skill-development' && (
              <div className="table-section" style={{ marginBottom: '40px', borderTop: '3px solid #1b5e20', paddingTop: '20px' }}>
                <h2 style={{ color: '#d94f00' }}><i className="fas fa-book-open"></i> Course Details (45 Days)</h2>
                <div className="table-responsive">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>S.No</th>
                        <th>Course Name</th>
                        <th>Number of Days</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeCourseRows.length > 0 ? (
                        activeCourseRows.map((r, i) => (
                          <tr key={i}>
                            <td style={{ fontWeight: 'bold' }}>{i + 1}</td>
                            <td>{r.col1 || r['Course Name'] || Object.values(r)[1] || '-'}</td>
                            <td>{r.col2 || r['Number of Days'] || Object.values(r)[2] || '-'}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="3" style={{textAlign: 'center', color: '#888', padding: '20px'}}>
                            Course details will be updated soon.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="table-section">
              <h2>Batch Details</h2>
              <div className="table-responsive">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>S.No</th>
                      {data.tableHeaders?.map((h, i) => <th key={i}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {currentTableRows.map((r, i) => (
                      <tr key={i}>
                        <td style={{ fontWeight: 'bold' }}>{(tablePage - 1) * rowsPerPage + i + 1}</td>
                        {data.tableHeaders?.map((_, j) => <td key={j}>{r[`col${j+1}`]}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              
              {totalTablePages > 1 && (
                <div className="number-pagination">
                  <button disabled={tablePage === 1} onClick={() => setTablePage(tablePage - 1)}>&laquo; Prev</button>
                  <div className="page-numbers">
                    {tablePageNumbers.map(num => (
                      <button key={num} className={`num-btn ${tablePage === num ? 'active-num' : ''}`} onClick={() => setTablePage(num)}>{num}</button>
                    ))}
                  </div>
                  <button disabled={tablePage === totalTablePages} onClick={() => setTablePage(tablePage + 1)}>Next &raquo;</button>
                </div>
              )}
            </div>

            <div className="gallery-section">
              <h2>Activity Gallery</h2>
              <div className="gallery-grid-3">
                {currentPhotos.map((photo, index) => (
                  <div className="gallery-card" key={index} onClick={() => setSelectedImage(photo.url)}>
                    <img src={optimizeImage(photo.url, { width: 600 })} alt={photo.village} loading="lazy" />
                    <div className="gallery-caption"><i className="fas fa-map-marker-alt"></i> {photo.village}</div>
                  </div>
                ))}
              </div>

              {totalGalleryPages > 1 && (
                <div className="number-pagination">
                  <button disabled={galleryPage === 1} onClick={() => setGalleryPage(galleryPage - 1)}>&laquo; Prev</button>
                  <div className="page-numbers">
                    {galleryPageNumbers.map(num => (
                      <button key={num} className={`num-btn ${galleryPage === num ? 'active-num' : ''}`} onClick={() => setGalleryPage(num)}>{num}</button>
                    ))}
                  </div>
                  <button disabled={galleryPage === totalGalleryPages} onClick={() => setGalleryPage(galleryPage + 1)}>Next &raquo;</button>
                </div>
              )}
            </div>
          </>
        )}

        {data.sections?.map((section, index) => {
          const activeGenericRows = section.table?.rows?.filter(r => r.status !== 'inactive') || [];
          return (
            <div key={index} className="section-block">
              <h2 className="section-title">{section.title}</h2>
              
              {section.table && (
                <div className="table-section" style={{ boxShadow: 'none', padding: '0', marginBottom: '30px' }}>
                  <div className="table-responsive">
                    <table className="custom-table">
                      <thead>
                        <tr>
                          <th>S.No</th>
                          {section.table.headers?.map((h, i) => <th key={i}>{h}</th>)}
                        </tr>
                      </thead>
                      <tbody>
                        {activeGenericRows.length > 0 ? (
                          activeGenericRows.map((r, i) => (
                            <tr key={i}>
                              <td style={{ fontWeight: 'bold' }}>{i + 1}</td>
                              {section.table.headers?.map((_, j) => (
                                <td key={j}>{r[`col${j+1}`]}</td>
                              ))}
                            </tr>
                          ))
                        ) : (
                          <tr><td colSpan={(section.table.headers?.length || 1) + 1} style={{textAlign: 'center', color: '#888'}}>No data available yet.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {section.photos?.length > 0 ? (
                <GalleryPagination 
                  photos={section.photos} 
                  photosPerPage={6}
                  onImageClick={setSelectedImage} 
                />
              ) : (
                <p style={{textAlign: 'center', color: '#888', fontStyle: 'italic'}}>No photos added to this gallery yet.</p>
              )}
            </div>
          );
        })}

      </div>

      {selectedImage && (
        <div className="image-modal" onClick={() => setSelectedImage(null)}>
          <span className="close-modal">&times;</span>
          <img src={optimizeImage(selectedImage, { width: 1600 })} alt="Enlarged view" className="modal-img" />
        </div>
      )}

    </div>
  );
};

export default InitiativeDetails;