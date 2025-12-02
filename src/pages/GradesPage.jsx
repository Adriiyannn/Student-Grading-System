import React, { useState, useEffect } from "react";
import Layout from "../js/Layout";
import { supabase } from "../supabaseClient";
import { studentsAnalyzer } from "../lib/ai";
import jsPDF from "jspdf";
import toast, { Toaster } from 'react-hot-toast';

export default function GradesPage() {
  const [grades, setGrades] = useState([]);
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState("");
  const [enrolledStudents, setEnrolledStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [newGrade, setNewGrade] = useState({
    student_id: "",
    subject_id: "",
    prelim: "",
    midterm: "",
    semi_finals: "",
    finals: ""
  });
  const [aiReport, setAiReport] = useState(null);
  const [loadingAI, setLoadingAI] = useState(false);

  useEffect(() => {
    fetchStudents();
    fetchSubjects();
    fetchGrades();
  }, []);

  useEffect(() => {
    if (selectedSubject) {
      fetchEnrolledStudents(selectedSubject);
      setNewGrade({ ...newGrade, subject_id: selectedSubject });
    }
  }, [selectedSubject]);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from("students").select("*");
      if (error) {
        toast.error('Failed to load students: ' + error.message);
        console.error(error);
      } else {
        setStudents(data || []);
      }
    } catch (error) {
      toast.error('An unexpected error occurred');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSubjects = async () => {
    try {
      const { data, error } = await supabase.from("subjects").select("*");
      if (error) {
        toast.error('Failed to load subjects: ' + error.message);
        console.error(error);
      } else {
        setSubjects(data || []);
      }
    } catch (error) {
      toast.error('An unexpected error occurred');
      console.error(error);
    }
  };

  const fetchGrades = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from("grades").select("*");
      if (error) {
        toast.error('Failed to load grades: ' + error.message);
        console.error(error);
      } else {
        const withGPA = (data || []).map(g => {
          const scores = [g.prelim, g.midterm, g.semi_finals, g.finals].map(Number);
          const gpa = scores.reduce((a, b) => a + b, 0) / scores.length;
          return { ...g, gpa: gpa.toFixed(2) };
        });
        setGrades(withGPA);
      }
    } catch (error) {
      toast.error('An unexpected error occurred');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  async function fetchEnrolledStudents(subjectId) {
    try {
      // try enrollment relation with nested students
      const { data: enrollmentData, error: enrollmentError } = await supabase
        .from("enrollments")
        .select(`student_id, students (id, first_name, last_name, student_number)`)
        .eq("subject_id", subjectId);

      if (enrollmentError || !enrollmentData) {
        // fallback: read student_ids from grades for the subject
        const { data: gradesData, error: gradesError } = await supabase
          .from("grades")
          .select("student_id")
          .eq("subject_id", subjectId);

        if (gradesError || !gradesData) {
          // final fallback: show all students
          setEnrolledStudents(students);
          return;
        }

        const studentIds = [...new Set((gradesData || []).map(g => g.student_id))];
        const enrolledStudentsList = students.filter(s => studentIds.includes(s.id));
        setEnrolledStudents(enrolledStudentsList.length ? enrolledStudentsList : students);
        return;
      }

      // success — use nested students list if available
      if (Array.isArray(enrollmentData) && enrollmentData.length > 0) {
        const studentsList = enrollmentData.map(e => e.students).filter(Boolean);
        setEnrolledStudents(studentsList.length ? studentsList : students);
      } else {
        setEnrolledStudents(students);
      }
    } catch (error) {
      console.error("Error in fetchEnrolledStudents:", error);
      setEnrolledStudents(students);
    }
  };

  const handleAddGrade = async (e) => {
    e.preventDefault();
    
    if (!newGrade.student_id || !newGrade.subject_id) {
      toast.error("Please select both subject and student");
      return;
    }

    const gradesArray = [newGrade.prelim, newGrade.midterm, newGrade.semi_finals, newGrade.finals];
    for (let grade of gradesArray) {
      const g = Number(grade);
      if (g < 1.0 || g > 5.0) {
        toast.error("Grades must be between 1.0 and 5.0");
        return;
      }
    }

    setLoading(true);
    const loadingToast = toast.loading('Saving grade...');

    try {
      const { error } = await supabase.from("grades").insert([newGrade]);
      if (error) {
        toast.error("Error saving grade: " + error.message, { id: loadingToast });
        console.error(error);
      } else {
        toast.success("Grade saved successfully!", { id: loadingToast });
        setNewGrade({ 
          student_id: "", 
          subject_id: selectedSubject, 
          prelim: "", 
          midterm: "", 
          semi_finals: "", 
          finals: "" 
        });
        fetchGrades();
      }
    } catch (error) {
      toast.error("An unexpected error occurred", { id: loadingToast });
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const getStudentName = (id) => {
    const s = students.find(st => st.id === id);
    return s ? `${s.first_name} ${s.last_name}` : "";
  };

  const getStudentId = (id) => {
    const s = students.find(st => st.id === id);
    return s ? (s.student_number || id) : id;
  };

  const getSubjectName = (id) => {
    const s = subjects.find(sub => sub.id === id);
    return s ? s.subject_name : "";
  };

  const generatePDF = () => {
    const loadingToast = toast.loading('Generating PDF...');
    try {
      const doc = new jsPDF({ unit: "pt", format: "letter" });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 40;
      const usableWidth = pageWidth - margin * 2;
      const rowHeight = 20;
      const headerHeight = 70;

      // Column width distribution (sum should be ~1)
      const colPercents = [0.08, 0.26, 0.18, 0.08, 0.08, 0.08, 0.08, 0.14];
      const colWidths = colPercents.map(p => Math.floor(p * usableWidth));

      const drawDocHeader = (titleY = margin) => {
        doc.setFillColor(34, 40, 49);
        doc.rect(0, 0, pageWidth, headerHeight + 10, "F");

        doc.setFontSize(14);
        doc.setTextColor(255, 255, 255);
        doc.setFont(undefined, "bold");
        doc.text("Underground", margin, titleY + 6);

        doc.setFontSize(18);
        doc.text("Student Grade Sheet", pageWidth / 2, titleY + 30, { align: "center" });

        doc.setFontSize(10);
        doc.setFont(undefined, "normal");
        doc.text(`Subject: ${getSubjectName(selectedSubject) || "All"}`, margin, titleY + 48);

        // thin divider
        doc.setDrawColor(200);
        doc.setLineWidth(0.5);
        doc.line(margin, headerHeight + 8, pageWidth - margin, headerHeight + 8);
      };

      const drawTableHeader = (y) => {
        const headers = ['ID', 'Student Name', 'Subject', 'Prelim', 'Midterm', 'Semi-Finals', 'Finals', 'GPA'];
        let x = margin;
        doc.setFontSize(9);
        doc.setFont(undefined, "bold");
        doc.setTextColor(255, 255, 255);
        doc.setFillColor(60, 64, 77);
        doc.rect(margin, y - 4, usableWidth, rowHeight, 'F');

        headers.forEach((h, i) => {
          const w = colWidths[i] || 50;
          const align = i >= 3 ? "right" : "left";
          const tx = align === "right" ? x + w - 6 : x + 6;
          doc.text(h, tx, y + rowHeight / 2 + 4, { align: align === "right" ? "right" : "left", maxWidth: w - 10 });
          x += w;
        });

        // reset color
        doc.setTextColor(0, 0, 0);
        doc.setFont(undefined, "normal");
      };

      // start page
      drawDocHeader();
      let rowY = headerHeight + 24;
      drawTableHeader(rowY);
      rowY += rowHeight + 2;

      grades.forEach((g, index) => {
        // page break
        if (rowY + rowHeight + 80 > pageHeight - margin) {
          doc.addPage();
          drawDocHeader();
          rowY = headerHeight + 24;
          drawTableHeader(rowY);
          rowY += rowHeight + 2;
        }

        // zebra
        if (index % 2 === 0) {
          doc.setFillColor(245, 245, 245);
          doc.rect(margin, rowY - 4, usableWidth, rowHeight, 'F');
        }

        // row contents
        const rowData = [
          getStudentId(g.student_id),
          getStudentName(g.student_id),
          getSubjectName(g.subject_id),
          g.prelim,
          g.midterm,
          g.semi_finals,
          g.finals,
          g.gpa
        ];

        let x = margin;
        rowData.forEach((cell, i) => {
          const w = colWidths[i] || 50;
          const isNumeric = i >= 3;
          const padding = 6;
          if (isNumeric) {
            doc.text(String(cell ?? ""), x + w - padding, rowY + rowHeight / 2 + 4, { align: "right", maxWidth: w - padding * 2 });
          } else {
            // wrap long names if necessary
            doc.text(String(cell ?? ""), x + padding, rowY + rowHeight / 2 + 4, { align: "left", maxWidth: w - padding * 2 });
          }
          x += w;
        });

        rowY += rowHeight + 4;
      });

      // increased gap before grade system and a divider
      let legendY = rowY + 32; // increased gap
      if (legendY > pageHeight - margin - 100) {
        doc.addPage();
        legendY = margin;
      } else {
        // draw a subtle divider above the legend
        doc.setDrawColor(220);
        doc.setLineWidth(0.5);
        doc.line(margin, legendY - 8, pageWidth - margin, legendY - 8);
      }

      doc.setFontSize(11);
      doc.setFont(undefined, "bold");
      doc.text("Grade System", margin, legendY);
      doc.setFont(undefined, "normal");
      const gradeSystem = [
        { grade: "1.0", percentage: "97 - 100%", desc: "Excellent" },
        { grade: "1.25", percentage: "94 - 96%", desc: "Excellent" },
        { grade: "1.5", percentage: "91 - 93%", desc: "Very Good" },
        { grade: "1.75", percentage: "88 - 90%", desc: "Very Good" },
        { grade: "2.0", percentage: "85 - 87%", desc: "Good" },
        { grade: "2.25", percentage: "82 - 84%", desc: "Good" },
        { grade: "2.5", percentage: "79 - 81%", desc: "Good" },
        { grade: "2.75", percentage: "76 - 78%", desc: "Satisfactory" },
        { grade: "3.0", percentage: "75%", desc: "Pass" },
        { grade: "5.0", percentage: "Below 75%", desc: "Fail" }
      ];

      let gx = margin;
      let gy = legendY + 18;
      doc.setFontSize(9);
      gradeSystem.forEach((it, idx) => {
        doc.text(it.grade, gx, gy);
        doc.text(it.percentage, gx + 60, gy);
        doc.text(it.desc, gx + 140, gy);
        gy += 12;
        if (gy > pageHeight - margin - 40) {
          doc.addPage();
          gy = margin + 20;
        }
      });

      // Footer: page numbers
      const pageCount = doc.getNumberOfPages();
      doc.setFontSize(9);
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setTextColor(120);
        doc.text(`Generated: ${new Date().toLocaleString()}`, margin, pageHeight - 20);
        doc.text(`Page ${i} of ${pageCount}`, pageWidth - margin, pageHeight - 20, { align: "right" });
      }

      doc.save("student_grades.pdf");
      toast.success("PDF generated successfully!", { id: loadingToast });
    } catch (error) {
      toast.error("Failed to generate PDF", { id: loadingToast });
      console.error(error);
    }
  };

  const handleGenerateAIReport = async () => {
    if (!selectedSubject) {
      toast.error("Please select a subject first.");
      return;
    }
    
    setLoadingAI(true);
    setAiReport(null);
    const loadingToast = toast.loading('Analyzing student performance...');
    
    try {
      const result = await studentsAnalyzer(selectedSubject);
      setAiReport(result);
      toast.success("AI analysis completed!", { id: loadingToast });
    } catch (error) {
      console.error("Error generating report:", error);
      toast.error("Failed to generate AI report", { id: loadingToast });
    } finally {
      setLoadingAI(false);
    }
  };

  const getGradeColor = (gpa) => {
    const g = Number(gpa);
    if (g <= 1.75) return "text-green-400";
    if (g <= 3.0) return "text-blue-400";
    return "text-red-400";
  };

  return (
    <Layout>
      <Toaster 
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#363636',
            color: '#fff',
          },
          success: {
            duration: 3000,
            iconTheme: {
              primary: '#10B981',
              secondary: '#fff',
            },
          },
          error: {
            duration: 4000,
            iconTheme: {
              primary: '#EF4444',
              secondary: '#fff',
            },
          },
        }}
      />

      <div className="min-h-screen p-6 bg-gradient-to-br from-gray-800 to-black text-white rounded-2xl">
        <h1 className="text-3xl font-bold mb-2">Grades Management</h1>
        <p className="text-gray-400 mb-6">College Grading System: 1.0 (Excellent) - 5.0 (Failed) | Passing: &lt;= 3.0</p>

        <div className="mb-6 bg-gray-900 p-4 rounded-lg">
          <label className="block mb-2 font-semibold">Select Subject:</label>
          <select
            value={selectedSubject}
            onChange={e => setSelectedSubject(e.target.value)}
            className="p-2 rounded w-full text-black"
            disabled={loading}
          >
            <option value="">-- Select a Subject --</option>
            {subjects.map(s => (
              <option key={s.id} value={s.id}>{s.subject_name}</option>
            ))}
          </select>
        </div>

        {selectedSubject && (
          <form onSubmit={handleAddGrade} className="mb-6 bg-gray-900 p-4 rounded-lg">
            <h2 className="text-xl font-semibold mb-4">Add Student Grades</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block mb-2">Student:</label>
                <select
                  value={newGrade.student_id}
                  onChange={e => setNewGrade({ ...newGrade, student_id: e.target.value })}
                  className="p-2 rounded w-full text-black"
                  required
                  disabled={loading}
                >
                  <option value="">Select Student</option>
                  {enrolledStudents.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.first_name} {s.last_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              {["prelim","midterm","semi_finals","finals"].map((field,i) => (
                <div key={i}>
                  <label className="block mb-2 capitalize">{field.replace("_"," ")} (1.0-5.0):</label>
                  <input 
                    type="number" 
                    min="1.0" 
                    max="5.0"
                    step="0.25"
                    value={newGrade[field]} 
                    onChange={e => setNewGrade({ ...newGrade, [field]: e.target.value })} 
                    className="p-2 rounded w-full text-black" 
                    placeholder="e.g. 1.5"
                    required 
                    disabled={loading}
                  />
                </div>
              ))}
            </div>

            <button 
              type="submit" 
              className="bg-indigo-600 text-white px-6 py-2 rounded shadow hover:bg-indigo-500 disabled:opacity-50"
              disabled={loading}
            >
              {loading ? 'Saving...' : 'Save Grades'}
            </button>
          </form>
        )}

        <div className="flex gap-3 mb-6">
          <button 
            onClick={generatePDF} 
            className="bg-green-600 px-4 py-2 rounded shadow hover:bg-green-500 disabled:opacity-50"
            disabled={loading}
          >
            Download PDF
          </button>
          <button 
            onClick={handleGenerateAIReport} 
            className="bg-orange-600 px-4 py-2 rounded shadow hover:bg-orange-500 disabled:opacity-50" 
            disabled={!selectedSubject || loadingAI || loading}
          >
            {loadingAI ? "Analyzing..." : "Generate AI Analysis Report"}
          </button>
        </div>

        {aiReport && (
          <div className="bg-gray-900 p-6 rounded-lg mb-6 border-2 border-orange-500">
            <h2 className="font-bold text-2xl mb-4 text-orange-400">📊 AI Analysis Report</h2>
            <div className="mb-4 bg-gray-800 p-4 rounded">
              <h3 className="font-semibold text-lg mb-2 text-yellow-300">Summary:</h3>
              <p className="text-gray-300">{aiReport.analysis}</p>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-green-900 p-4 rounded border-2 border-green-500">
                <h3 className="font-semibold text-lg mb-2">✅ Passed Students (GPA &lt;= 3.0):</h3>
                {aiReport.passedStudents.length ? (
                  <ul className="list-disc list-inside space-y-1">
                    {aiReport.passedStudents.map((name, i) => <li key={i} className="text-green-200">{name}</li>)}
                  </ul>
                ) : <p className="text-gray-400 italic">No students passed</p>}
              </div>
              <div className="bg-red-900 p-4 rounded border-2 border-red-500">
                <h3 className="font-semibold text-lg mb-2">❌ Failed Students (GPA &gt; 3.0):</h3>
                {aiReport.failedStudents.length ? (
                  <ul className="list-disc list-inside space-y-1">
                    {aiReport.failedStudents.map((name, i) => <li key={i} className="text-red-200">{name}</li>)}
                  </ul>
                ) : <p className="text-gray-400 italic">No students failed</p>}
              </div>
            </div>
          </div>
        )}

        {/* Loading Spinner */}
        {loading && (
          <div className="flex justify-center items-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div>
          </div>
        )}

        {/* Grades Table */}
        {!loading && (
          <div className="overflow-x-auto rounded-lg shadow-inner">
            <table className="min-w-full divide-y divide-gray-600">
              <thead className="bg-gray-700">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Student ID</th>
                  <th className="px-4 py-3">Student Name</th>
                  <th className="px-4 py-3">Subject</th>
                  <th className="px-4 py-3">Prelim</th>
                  <th className="px-4 py-3">Midterm</th>
                  <th className="px-4 py-3">Semi-Finals</th>
                  <th className="px-4 py-3">Finals</th>
                  <th className="px-4 py-3">GPA</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-600">
                {grades.length > 0 ? (
                  grades.map((g, i) => (
                    <tr key={i} className="hover:bg-gray-700 transition">
                      <td className="px-4 py-3">{i+1}</td>
                      <td className="px-4 py-3">{getStudentId(g.student_id)}</td>
                      <td className="px-4 py-3">{getStudentName(g.student_id)}</td>
                      <td className="px-4 py-3">{getSubjectName(g.subject_id)}</td>
                      <td className="px-4 py-3">{g.prelim}</td>
                      <td className="px-4 py-3">{g.midterm}</td>
                      <td className="px-4 py-3">{g.semi_finals}</td>
                      <td className="px-4 py-3">{g.finals}</td>
                      <td className={`px-4 py-3 font-bold ${getGradeColor(g.gpa)}`}>{g.gpa}</td>
                      <td className={`px-4 py-3 font-bold ${Number(g.gpa)<=3.0 ? 'text-green-400':'text-red-400'}`}>
                        {Number(g.gpa)<=3.0 ? 'PASSED' : 'FAILED'}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="10" className="text-center py-4 text-gray-400">
                      No grades found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}