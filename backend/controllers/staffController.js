const Staff = require('../models/Staff');
const jwt = require('jsonwebtoken');

// Only these categories get an Experience Certificate
const CERT_ELIGIBLE_CATEGORIES = ['Coordinator', 'VVK Instructor', 'Computer Teacher'];

// Generates the next sequential ID for a given field/prefix, e.g. GVS-STAFF-ID-001
const generateNextId = async (field, prefix, numDigits) => {
  const regex = new RegExp(`^${prefix}`);
  const last = await Staff.findOne({ [field]: { $regex: regex } }).sort({ createdAt: -1 });
  let nextNum = 1;
  if (last && last[field]) {
    const numPart = last[field].replace(prefix, '');
    if (!isNaN(parseInt(numPart, 10))) nextNum = parseInt(numPart, 10) + 1;
  }
  return `${prefix}${String(nextNum).padStart(numDigits, '0')}`;
};

const getStaff = async (req, res) => {
  try {
    // Phone and email are only sent to a logged-in admin.
    let isAdmin = false;
    try {
      const token = (req.headers.authorization || '').split(' ')[1];
      const { id, sid } = jwt.verify(token, process.env.JWT_SECRET);
      const user = await require('../models/User').findById(id);
      isAdmin = !!user && user.role === 'admin' && user.currentSessionToken === (sid || null);
    } catch (e) { /* public visitor */ }
    const hide = isAdmin ? '-password -currentSessionToken' : '-password -currentSessionToken -phone -email';
    const staff = await Staff.find().select(hide).sort({ createdAt: -1 });
    res.json(staff);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const addStaff = async (req, res) => {
  try {
    // Every staff member gets their own Staff ID (separate from the certificate number)
    req.body.staffId = await generateNextId('staffId', 'GVS-STAFF-ID-', 3);

    // Auto-generate the experience certificate ID for eligible categories
    if (CERT_ELIGIBLE_CATEGORIES.includes(req.body.category)) {
      req.body.experienceCertId = await generateNextId('experienceCertId', 'GVS-EXP-', 6);
    }

    const staff = await Staff.create(req.body);
    res.status(201).json({ message: "New staff member added successfully!", staff: { ...staff.toObject(), password: undefined } });
  } catch (error) {
    res.status(400).json({ message: "An error occurred. Please try again.", error: error.message });
  }
};

const deleteStaff = async (req, res) => {
  try {
    await Staff.findByIdAndDelete(req.params.id);
    res.json({ message: "Staff member deleted successfully." });
  } catch (error) {
    res.status(500).json({ message: "Could not delete", error: error.message });
  }
};

const updateStaff = async (req, res) => {
  try {
    const existing = await Staff.findById(req.params.id);

    // Backfill a Staff ID for older records that don't have one yet
    if (existing && !existing.staffId) {
      req.body.staffId = await generateNextId('staffId', 'GVS-STAFF-ID-', 3);
    }

    // If category was changed to an eligible one and there's no cert ID yet, generate one
    if (CERT_ELIGIBLE_CATEGORIES.includes(req.body.category) && existing && !existing.experienceCertId) {
      req.body.experienceCertId = await generateNextId('experienceCertId', 'GVS-EXP-', 6);
    }

    const updatedStaff = await Staff.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ message: "Staff details updated successfully!", staff: updatedStaff && { ...updatedStaff.toObject(), password: undefined } });
  } catch (error) {
    res.status(500).json({ message: "Update failed", error: error.message });
  }
};

// Public: anyone can verify a staff experience certificate by name + father's name
const verifyExperienceCertificate = async (req, res) => {
  try {
    const esc = (v) => String(v || '').trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const name = esc(req.body.name);
    const fatherName = esc(req.body.fatherName);
    const category = req.body.category ? String(req.body.category) : undefined;
    if (!name || !fatherName) return res.status(400).json({ message: "Name and father's name are required." });
    const baseQuery = {
      name: new RegExp(`^${name}$`, 'i'),
      fatherName: new RegExp(`^${fatherName}$`, 'i'),
      category: { $in: CERT_ELIGIBLE_CATEGORIES }
    };

    // Same person may have worked in more than one role (e.g. VVK Instructor
    // earlier, Computer Teacher now) — each is a separate staff record.
    const matches = await Staff.find(baseQuery);
    const withCert = matches.filter(s => s.experienceCertId);

    if (withCert.length === 0) {
      return res.status(404).json({ message: "No experience certificate found with these details." });
    }

    if (withCert.length > 1 && !category) {
      // Ambiguous — ask the frontend to let the person pick which role
      return res.status(200).json({
        multipleFound: true,
        options: withCert.map(s => s.category)
      });
    }

    const staff = category
      ? withCert.find(s => s.category === category)
      : withCert[0];

    if (!staff) {
      return res.status(404).json({ message: `No experience certificate found for ${name} as a ${category}.` });
    }

    const { password, phone, currentSessionToken, ...safe } = staff.toObject();
    res.status(200).json(safe);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// Protected: a logged-in staff member can only fetch their OWN data, for downloading their own certificate
const getMyCertificateData = async (req, res) => {
  try {
    const staff = req.user; // set by the protect middleware from the staff's own token
    if (!staff || !staff.category) {
      return res.status(404).json({ message: "Staff not found" });
    }
    if (!CERT_ELIGIBLE_CATEGORIES.includes(staff.category)) {
      return res.status(403).json({ message: "Experience certificates are only available for Coordinators, VVK Instructors, and Computer Teachers." });
    }
    res.status(200).json(staff);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const staffLogin = async (req, res) => {
  const { phone, password, category, purpose } = req.body;
  try {
    // Regular login (daily reports etc.) requires an active account.
    // Viewing/downloading their OWN experience certificate should still work
    // even if they've become inactive (e.g. left GVS) — that's often exactly
    // when they need proof of their past experience the most.
    const query = purpose === 'certificate' ? { phone } : { phone, status: 'active' };
    const staffList = await Staff.find(query);
    // Older records hold plain text; they are hashed on first successful login
    const bcrypt = require('bcryptjs');
    let matches = [];
    for (const s of staffList) {
      const stored = s.password || '';
      const isHash = /^\$2[aby]\$/.test(stored);
      if (isHash ? await bcrypt.compare(String(password || ''), stored) : stored === password) {
        if (!isHash) await Staff.updateOne({ _id: s._id }, { password: await bcrypt.hash(stored, 10) });
        matches.push(s);
      }
    }

    // Same person can have more than one staff record (different roles, same
    // phone/password) — if a category was specified, prefer that exact record.
    if (category) {
      const exact = matches.find(s => s.category === category);
      if (exact) matches = [exact];
    }

    const staff = matches[0];

    if (staff) {
      // Staff login token, expires in 1 hour (no single-device lock, timer handles session expiry)
      // Newest dashboard login wins. A certificate login leaves that session alone.
      const claims = { id: staff._id };
      if (purpose === 'certificate') claims.purpose = 'certificate';
      else {
        claims.sid = require('crypto').randomUUID();
        await Staff.updateOne({ _id: staff._id }, { currentSessionToken: claims.sid });
      }
      const token = jwt.sign(claims, process.env.JWT_SECRET, { expiresIn: '1h' });

      res.json({ 
        _id: staff._id, 
        name: staff.name, 
        role: staff.role, 
        category: staff.category, 
        village: staff.village, 
        mandal: staff.mandal,
        token 
      });
    } else {
      res.status(401).json({ message: 'Incorrect phone number or password!' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Function to clear the staff session lock on logout
const logoutStaff = async (req, res) => {
  const id = req.user._id;
  try {
    const staff = await Staff.findById(id);
    if (staff) {
      staff.currentSessionToken = null; // clear the lock
      await staff.save();
    }
    res.json({ message: "Logged out securely" });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = { getStaff, addStaff, deleteStaff, updateStaff, staffLogin, logoutStaff, verifyExperienceCertificate, getMyCertificateData };