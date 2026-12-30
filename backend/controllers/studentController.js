const Student = require('../models/Student');

// Generates the next sequential ID for a given field/prefix, e.g. GVS-STU-ID-001
const generateNextId = async (field, prefix, numDigits) => {
  const regex = new RegExp(`^${prefix}`);
  const last = await Student.findOne({ [field]: { $regex: regex } }).sort({ createdAt: -1 });
  let nextNum = 1;
  if (last && last[field]) {
    const numPart = last[field].replace(prefix, '');
    if (!isNaN(parseInt(numPart, 10))) nextNum = parseInt(numPart, 10) + 1;
  }
  return `${prefix}${String(nextNum).padStart(numDigits, '0')}`;
};

const addStudent = async (req, res) => {
  try {
    // Every student gets their own Student ID (separate from the certificate number)
    req.body.studentId = await generateNextId('studentId', 'GVS-STU-ID-', 3);

    // Auto-generate serial number
    if (req.body.category === 'Computer') {
      const lastStudent = await Student.findOne({
        category: 'Computer',
        certificateSerialNo: { $regex: /^GVS-KDC-/ }
      }).sort({ createdAt: -1 }); 

      let nextNum = 1;
      if (lastStudent && lastStudent.certificateSerialNo) {
        const parts = lastStudent.certificateSerialNo.split('-');
        if (parts.length === 3) {
          nextNum = parseInt(parts[2], 10) + 1; // increment from the last number
        }
      }
      // Pad to 6 digits automatically (e.g. 000001)
      req.body.certificateSerialNo = `GVS-KDC-${String(nextNum).padStart(6, '0')}`;
    }

    const student = await Student.create(req.body);
    res.status(201).json({ message: "Student added successfully!", student });
  } catch (error) {
    res.status(400).json({ message: "An error occurred", error: error.message });
  }
};

const getStudents = async (req, res) => {
  try {
    const filter = req.query.village ? { village: req.query.village } : {};
    const students = await Student.find(filter).sort({ createdAt: -1 });
    res.json(students);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const deleteStudent = async (req, res) => {
  try {
    await Student.findByIdAndDelete(req.params.id);
    res.json({ message: "Student record deleted." });
  } catch (error) {
    res.status(500).json({ message: "Could not delete", error: error.message });
  }
};

const updateStudent = async (req, res) => {
  try {
    const existing = await Student.findById(req.params.id);

    // Backfill a Student ID for older records that don't have one yet
    if (existing && !existing.studentId) {
      req.body.studentId = await generateNextId('studentId', 'GVS-STU-ID-', 3);
    }

    // Backfill the certificate serial number too, for Computer-category
    // students that were added before this field existed (or missed it for
    // any other reason) — otherwise it stays stuck showing "-" forever.
    const category = req.body.category || (existing && existing.category);
    if (category === 'Computer' && existing && (!existing.certificateSerialNo || existing.certificateSerialNo === '-')) {
      const lastStudent = await Student.findOne({
        category: 'Computer',
        certificateSerialNo: { $regex: /^GVS-KDC-/ }
      }).sort({ createdAt: -1 });

      let nextNum = 1;
      if (lastStudent && lastStudent.certificateSerialNo) {
        const parts = lastStudent.certificateSerialNo.split('-');
        if (parts.length === 3) {
          nextNum = parseInt(parts[2], 10) + 1;
        }
      }
      req.body.certificateSerialNo = `GVS-KDC-${String(nextNum).padStart(6, '0')}`;
    }

    const updatedStudent = await Student.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ message: "Details updated successfully!", student: updatedStudent });
  } catch (error) {
    res.status(500).json({ message: "Update failed", error: error.message });
  }
};

// Public certificate verification endpoint (no auth required)
const verifyCertificate = async (req, res) => {
  try {
    const searchKey = String(req.body.searchKey || '').trim();
    const batchNumber = String(req.body.batchNumber || '').trim();
    if (!searchKey) return res.status(400).json({ message: "Phone or certificate number is required." }); // searchKey: certificate serial number or phone number
    const query = {
      category: 'Computer',
      $or: [
        { certificateSerialNo: searchKey },
        { phone: searchKey }
      ]
    };
    // If a batch number is also given, use it to pick the right record
    // (useful when the same student joined more than one batch)
    if (batchNumber) query.batchNumber = batchNumber;

    const student = await Student.findOne(query);

    if (student) {
      res.status(200).json(student);
    } else {
      res.status(404).json({ message: "No certificate found with these details." });
    }
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// Public: verify directly by serial number only (used when a QR code on the
// physical certificate is scanned — the QR itself is the proof, so no name
// re-entry is required)
const verifyBySerial = async (req, res) => {
  try {
    const student = await Student.findOne({ category: 'Computer', certificateSerialNo: req.params.serialNo });
    if (student) {
      res.status(200).json(student);
    } else {
      res.status(404).json({ message: "Certificate not found." });
    }
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = { addStudent, getStudents, deleteStudent, updateStudent, verifyCertificate, verifyBySerial };