import React, { useState, useEffect } from 'react';
import Layout from '../js/Layout';
import { supabase } from '../supabaseClient';
import toast, { Toaster } from 'react-hot-toast';

export default function StudentsPage() {
  const [students, setStudents] = useState([]);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [newStudent, setNewStudent] = useState({
    first_name: '',
    last_name: '',
    student_number: '',
    course: '',
    year_level: 1
  });
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [modalData, setModalData] = useState({
    first_name: '',
    last_name: '',
    student_number: '',
    course: '',
    year_level: 1
  });

  useEffect(() => {
    fetchStudents();
  }, []);

  useEffect(() => {
    if (searchTerm.trim() === '') {
      setFilteredStudents(students);
    } else {
      const filtered = students.filter(s =>
        s.student_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.last_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.course?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredStudents(filtered);
    }
  }, [searchTerm, students]);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from('students').select('*');
      if (error) {
        toast.error('Failed to load students: ' + error.message);
        console.error(error);
      } else {
        setStudents(data);
        setFilteredStudents(data);
      }
    } catch (error) {
      toast.error('An unexpected error occurred');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddStudent = async (e) => {
    e.preventDefault();
    setLoading(true);
    const loadingToast = toast.loading('Adding student...');
    
    try {
      const { error } = await supabase.from('students').insert([{
        ...newStudent,
        year_level: Number(newStudent.year_level)
      }]);
      
      if (error) {
        toast.error('Failed to add student: ' + error.message, { id: loadingToast });
        console.error(error);
      } else {
        toast.success('Student added successfully!', { id: loadingToast });
        setNewStudent({ first_name: '', last_name: '', student_number: '', course: '', year_level: 1 });
        setIsAddModalOpen(false);
        fetchStudents();
      }
    } catch (error) {
      toast.error('An unexpected error occurred', { id: loadingToast });
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = (student) => {
    setEditingStudent(student);
    setModalData({
      first_name: student.first_name,
      last_name: student.last_name,
      student_number: student.student_number,
      course: student.course,
      year_level: student.year_level
    });
    setIsEditModalOpen(true);
  };

  const closeEditModal = () => {
    setIsEditModalOpen(false);
    setEditingStudent(null);
    setModalData({ first_name: '', last_name: '', student_number: '', course: '', year_level: 1 });
  };

  const handleUpdateStudent = async () => {
    setLoading(true);
    const loadingToast = toast.loading('Updating student...');
    
    try {
      const { error } = await supabase
        .from('students')
        .update({
          first_name: modalData.first_name,
          last_name: modalData.last_name,
          student_number: modalData.student_number,
          course: modalData.course,
          year_level: Number(modalData.year_level)
        })
        .eq('id', editingStudent.id);

      if (error) {
        toast.error('Failed to update student: ' + error.message, { id: loadingToast });
        console.error(error);
      } else {
        toast.success('Student updated successfully!', { id: loadingToast });
        closeEditModal();
        fetchStudents();
      }
    } catch (error) {
      toast.error('An unexpected error occurred', { id: loadingToast });
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteStudent = async (id) => {
    if (!window.confirm('Are you sure you want to delete this student? This will also delete all their grades and enrollments.')) return;

    setLoading(true);
    const loadingToast = toast.loading('Deleting student...');

    try {
      // First, delete related grades
      const { error: gradesError } = await supabase
        .from('grades')
        .delete()
        .eq('student_id', id);

      if (gradesError) {
        toast.error('Failed to delete student grades: ' + gradesError.message, { id: loadingToast });
        console.error('Error deleting grades:', gradesError);
        setLoading(false);
        return;
      }

      // Then, delete related enrollments (if table exists)
      const { error: enrollmentsError } = await supabase
        .from('enrollments')
        .delete()
        .eq('student_id', id);

      // Ignore error if enrollments table doesn't exist
      if (enrollmentsError && !enrollmentsError.message.includes('does not exist')) {
        console.error('Error deleting enrollments:', enrollmentsError);
      }

      // Finally, delete the student
      const { error: studentError } = await supabase
        .from('students')
        .delete()
        .eq('id', id);

      if (studentError) {
        toast.error('Failed to delete student: ' + studentError.message, { id: loadingToast });
        console.error('Error deleting student:', studentError);
      } else {
        toast.success('Student and all related data deleted successfully!', { id: loadingToast });
        fetchStudents();
      }
    } catch (error) {
      toast.error('An unexpected error occurred', { id: loadingToast });
      console.error('Unexpected error:', error);
    } finally {
      setLoading(false);
    }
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
      
      <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-700 p-6 flex flex-col gap-6">
        <h1 className="text-2xl font-bold text-white">Students</h1>

        {/* Add Student Button */}
        <button
          onClick={() => setIsAddModalOpen(true)}
          className="px-6 py-2 rounded bg-indigo-600 text-white w-fit hover:bg-indigo-700 disabled:opacity-50"
          disabled={loading}
        >
          Add Student
        </button>

        {/* Add Student Modal */}
        {isAddModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-gray-800 p-6 rounded-xl w-full max-w-md mx-4 shadow-lg">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-white">Add New Student</h2>
                <button 
                  onClick={() => setIsAddModalOpen(false)} 
                  className="text-gray-400 hover:text-white text-2xl"
                  disabled={loading}
                >
                  ×
                </button>
              </div>
              <form onSubmit={handleAddStudent} className="flex flex-col gap-3">
                <input 
                  placeholder="Student Number" 
                  value={newStudent.student_number} 
                  onChange={e => setNewStudent({ ...newStudent, student_number: e.target.value })} 
                  className="p-2 rounded w-full text-black" 
                  required 
                  disabled={loading}
                />
                <input 
                  placeholder="First Name" 
                  value={newStudent.first_name} 
                  onChange={e => setNewStudent({ ...newStudent, first_name: e.target.value })} 
                  className="p-2 rounded w-full text-black" 
                  required 
                  disabled={loading}
                />
                <input 
                  placeholder="Last Name" 
                  value={newStudent.last_name} 
                  onChange={e => setNewStudent({ ...newStudent, last_name: e.target.value })} 
                  className="p-2 rounded w-full text-black" 
                  required 
                  disabled={loading}
                />
                <input 
                  placeholder="Course" 
                  value={newStudent.course} 
                  onChange={e => setNewStudent({ ...newStudent, course: e.target.value })} 
                  className="p-2 rounded w-full text-black" 
                  required 
                  disabled={loading}
                />
                <input 
                  type="number" 
                  placeholder="Year Level" 
                  value={newStudent.year_level} 
                  onChange={e => setNewStudent({ ...newStudent, year_level: Number(e.target.value) })} 
                  className="p-2 rounded w-full text-black" 
                  min="1"
                  max="5"
                  required 
                  disabled={loading}
                />

                <div className="flex gap-2 mt-4">
                  <button 
                    type="submit"
                    className="flex-1 bg-indigo-600 text-white px-4 py-2 rounded shadow hover:bg-indigo-500 disabled:opacity-50"
                    disabled={loading}
                  >
                    {loading ? 'Adding...' : 'Add Student'}
                  </button>
                  <button 
                    type="button" 
                    onClick={() => setIsAddModalOpen(false)} 
                    className="bg-gray-600 text-white px-4 py-2 rounded shadow hover:bg-gray-700 disabled:opacity-50"
                    disabled={loading}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Edit Student Modal */}
        {isEditModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-gray-800 p-6 rounded-xl w-full max-w-md mx-4 shadow-lg">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-white">Edit Student</h2>
                <button 
                  onClick={closeEditModal} 
                  className="text-gray-400 hover:text-white text-2xl"
                  disabled={loading}
                >
                  ×
                </button>
              </div>
              <div className="flex flex-col gap-3">
                <input 
                  placeholder="Student Number" 
                  value={modalData.student_number} 
                  onChange={e => setModalData({ ...modalData, student_number: e.target.value })} 
                  className="p-2 rounded w-full text-black" 
                  disabled={loading}
                />
                <input 
                  placeholder="First Name" 
                  value={modalData.first_name} 
                  onChange={e => setModalData({ ...modalData, first_name: e.target.value })} 
                  className="p-2 rounded w-full text-black" 
                  disabled={loading}
                />
                <input 
                  placeholder="Last Name" 
                  value={modalData.last_name} 
                  onChange={e => setModalData({ ...modalData, last_name: e.target.value })} 
                  className="p-2 rounded w-full text-black" 
                  disabled={loading}
                />
                <input 
                  placeholder="Course" 
                  value={modalData.course} 
                  onChange={e => setModalData({ ...modalData, course: e.target.value })} 
                  className="p-2 rounded w-full text-black" 
                  disabled={loading}
                />
                <input 
                  type="number" 
                  placeholder="Year Level" 
                  value={modalData.year_level} 
                  onChange={e => setModalData({ ...modalData, year_level: Number(e.target.value) })} 
                  className="p-2 rounded w-full text-black"
                  min="1"
                  max="5"
                  disabled={loading}
                />

                <div className="flex gap-2 mt-4">
                  <button 
                    onClick={handleUpdateStudent}
                    className="flex-1 bg-indigo-600 text-white px-4 py-2 rounded shadow hover:bg-indigo-500 disabled:opacity-50"
                    disabled={loading}
                  >
                    {loading ? 'Updating...' : 'Update Student'}
                  </button>
                  <button 
                    onClick={closeEditModal} 
                    className="bg-gray-600 text-white px-4 py-2 rounded shadow hover:bg-gray-700 disabled:opacity-50"
                    disabled={loading}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Search */}
        <div className="bg-gray-800 p-4 rounded-xl shadow">
          <input
            type="text"
            placeholder="Search students by name, number, or course..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full p-2 rounded text-black"
            disabled={loading}
          />
          {searchTerm && (
            <p className="text-gray-400 text-sm mt-2">
              Found {filteredStudents.length} student(s)
            </p>
          )}
        </div>

        {/* Loading Spinner */}
        {loading && (
          <div className="flex justify-center items-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div>
          </div>
        )}

        {/* Students Table */}
        {!loading && (
          <div className="overflow-x-auto rounded-xl shadow-inner bg-gray-800 p-4">
            <table className="min-w-full table-auto text-white">
              <thead>
                <tr className="bg-gray-700">
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Student No.</th>
                  <th className="px-4 py-3">First Name</th>
                  <th className="px-4 py-3">Last Name</th>
                  <th className="px-4 py-3">Course</th>
                  <th className="px-4 py-3">Year</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.length > 0 ? (
                  filteredStudents.map((s, i) => (
                    <tr key={s.id} className="hover:bg-gray-700 border-b border-gray-600">
                      <td className="px-4 py-3 text-center">{i + 1}</td>
                      <td className="px-4 py-3">{s.student_number}</td>
                      <td className="px-4 py-3">{s.first_name}</td>
                      <td className="px-4 py-3">{s.last_name}</td>
                      <td className="px-4 py-3">{s.course}</td>
                      <td className="px-4 py-3 text-center">{s.year_level}</td>
                      <td className="px-4 py-3 text-center">
                        <button 
                          onClick={() => openEditModal(s)} 
                          className="text-blue-400 hover:text-blue-300 mr-3 disabled:opacity-50"
                          disabled={loading}
                        >
                          Edit
                        </button>
                        <button 
                          onClick={() => handleDeleteStudent(s.id)} 
                          className="text-red-400 hover:text-red-300 disabled:opacity-50"
                          disabled={loading}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" className="text-center py-4 text-gray-400">
                      No students found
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