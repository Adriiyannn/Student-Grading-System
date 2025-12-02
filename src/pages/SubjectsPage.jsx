import React, { useState, useEffect } from 'react';
import Layout from '../js/Layout';
import { supabase } from '../supabaseClient';
import toast, { Toaster } from 'react-hot-toast';

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [newSubject, setNewSubject] = useState({ subject_code: '', subject_name: '', instructor: '' });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);
  const [modalData, setModalData] = useState({ subject_code: '', subject_name: '', instructor: '' });

  useEffect(() => { fetchSubjects(); }, []);

  const fetchSubjects = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from('subjects').select('*');
      if (error) {
        toast.error('Failed to load subjects: ' + error.message);
        console.error(error);
      } else {
        setSubjects(data);
      }
    } catch (error) {
      toast.error('An unexpected error occurred');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddSubject = async (e) => {
    e.preventDefault();
    setLoading(true);
    const loadingToast = toast.loading('Adding subject...');

    try {
      const { error } = await supabase.from('subjects').insert([newSubject]);
      if (error) {
        toast.error('Failed to add subject: ' + error.message, { id: loadingToast });
        console.error(error);
      } else {
        toast.success('Subject added successfully!', { id: loadingToast });
        setNewSubject({ subject_code: '', subject_name: '', instructor: '' });
        setIsAddModalOpen(false);
        fetchSubjects();
      }
    } catch (error) {
      toast.error('An unexpected error occurred', { id: loadingToast });
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = (subject) => {
    setEditingSubject(subject);
    setModalData({
      subject_code: subject.subject_code,
      subject_name: subject.subject_name,
      instructor: subject.instructor
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingSubject(null);
    setModalData({ subject_code: '', subject_name: '', instructor: '' });
  };

  const handleUpdateSubject = async () => {
    setLoading(true);
    const loadingToast = toast.loading('Updating subject...');

    try {
      const { error } = await supabase.from('subjects').update(modalData).eq('id', editingSubject.id);
      if (error) {
        toast.error('Failed to update subject: ' + error.message, { id: loadingToast });
        console.error(error);
      } else {
        toast.success('Subject updated successfully!', { id: loadingToast });
        closeModal();
        fetchSubjects();
      }
    } catch (error) {
      toast.error('An unexpected error occurred', { id: loadingToast });
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this subject? This will also delete all related grades.')) return;
    
    setLoading(true);
    const loadingToast = toast.loading('Deleting subject...');

    try {
      // First, delete related grades
      const { error: gradesError } = await supabase
        .from('grades')
        .delete()
        .eq('subject_id', id);

      if (gradesError) {
        toast.error('Failed to delete related grades: ' + gradesError.message, { id: loadingToast });
        console.error(gradesError);
        setLoading(false);
        return;
      }

      // Then, delete related enrollments (if table exists)
      const { error: enrollmentsError } = await supabase
        .from('enrollments')
        .delete()
        .eq('subject_id', id);

      // Ignore error if enrollments table doesn't exist
      if (enrollmentsError && !enrollmentsError.message.includes('does not exist')) {
        console.error('Error deleting enrollments:', enrollmentsError);
      }

      // Finally, delete the subject
      const { error } = await supabase.from('subjects').delete().eq('id', id);
      if (error) {
        toast.error('Failed to delete subject: ' + error.message, { id: loadingToast });
        console.error(error);
      } else {
        toast.success('Subject and all related data deleted successfully!', { id: loadingToast });
        fetchSubjects();
      }
    } catch (error) {
      toast.error('An unexpected error occurred', { id: loadingToast });
      console.error(error);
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

      <div className="min-h-screen p-6 bg-gradient-to-br from-gray-800 to-black text-white rounded-2xl">
        <h1 className="text-3xl font-bold mb-6">Subjects</h1>
        
        {/* Add Subject Button */}
        <button
          onClick={() => setIsAddModalOpen(true)}
          className="mb-6 bg-indigo-600 text-white px-6 py-2 rounded shadow hover:bg-indigo-500 disabled:opacity-50"
          disabled={loading}
        >
          Add Subject
        </button>

        {/* Add Subject Modal */}
        {isAddModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-gray-800 rounded-lg p-6 w-full max-w-md mx-4">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">Add New Subject</h2>
                <button 
                  onClick={() => setIsAddModalOpen(false)} 
                  className="text-gray-400 hover:text-white text-2xl"
                  disabled={loading}
                >
                  ×
                </button>
              </div>
              <form onSubmit={handleAddSubject} className="flex flex-col gap-3">
                <input 
                  placeholder="Subject Code" 
                  value={newSubject.subject_code} 
                  onChange={e => setNewSubject({ ...newSubject, subject_code: e.target.value })} 
                  className="p-2 rounded text-black" 
                  required 
                  disabled={loading}
                />
                <input 
                  placeholder="Subject Name" 
                  value={newSubject.subject_name} 
                  onChange={e => setNewSubject({ ...newSubject, subject_name: e.target.value })} 
                  className="p-2 rounded text-black" 
                  required 
                  disabled={loading}
                />
                <input 
                  placeholder="Instructor" 
                  value={newSubject.instructor} 
                  onChange={e => setNewSubject({ ...newSubject, instructor: e.target.value })} 
                  className="p-2 rounded text-black" 
                  required 
                  disabled={loading}
                />
                <div className="flex gap-2 mt-2">
                  <button 
                    type="submit"
                    className="flex-1 bg-indigo-600 text-white px-4 py-2 rounded shadow hover:bg-indigo-500 disabled:opacity-50"
                    disabled={loading}
                  >
                    {loading ? 'Adding...' : 'Add Subject'}
                  </button>
                  <button 
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    className="bg-gray-600 text-white px-4 py-2 rounded shadow hover:bg-gray-500 disabled:opacity-50"
                    disabled={loading}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Loading Spinner */}
        {loading && (
          <div className="flex justify-center items-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div>
          </div>
        )}

        {/* Subjects Table */}
        {!loading && (
          <div className="overflow-x-auto rounded-lg shadow-inner">
            <table className="min-w-full divide-y divide-gray-600">
              <thead className="bg-gray-700">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Subject</th>
                  <th className="px-4 py-3">Instructor</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-600">
                {subjects.length > 0 ? (
                  subjects.map((s, i) => (
                    <tr key={s.id} className="hover:bg-gray-700 transition">
                      <td className="px-4 py-3 text-center">{i+1}</td>
                      <td className="px-4 py-3">{s.subject_code}</td>
                      <td className="px-4 py-3">{s.subject_name}</td>
                      <td className="px-4 py-3">{s.instructor}</td>
                      <td className="px-4 py-3 text-center">
                        <button 
                          onClick={() => openEditModal(s)}
                          className="text-blue-400 hover:text-blue-300 mr-3 disabled:opacity-50"
                          disabled={loading}
                        >
                          Edit
                        </button>
                        <button 
                          onClick={() => handleDelete(s.id)}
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
                    <td colSpan="5" className="text-center py-4 text-gray-400">
                      No subjects found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Edit Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-gray-800 rounded-lg p-6 w-full max-w-md mx-4">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">Edit Subject</h2>
                <button 
                  onClick={closeModal} 
                  className="text-gray-400 hover:text-white text-2xl"
                  disabled={loading}
                >
                  ×
                </button>
              </div>
              <div className="flex flex-col gap-3">
                <input 
                  placeholder="Code" 
                  value={modalData.subject_code} 
                  onChange={e => setModalData({ ...modalData, subject_code: e.target.value })} 
                  className="p-2 rounded text-black" 
                  disabled={loading}
                />
                <input 
                  placeholder="Subject Name" 
                  value={modalData.subject_name} 
                  onChange={e => setModalData({ ...modalData, subject_name: e.target.value })} 
                  className="p-2 rounded text-black" 
                  disabled={loading}
                />
                <input 
                  placeholder="Instructor" 
                  value={modalData.instructor} 
                  onChange={e => setModalData({ ...modalData, instructor: e.target.value })} 
                  className="p-2 rounded text-black" 
                  disabled={loading}
                />
                <div className="flex gap-2 mt-2">
                  <button 
                    onClick={handleUpdateSubject}
                    className="flex-1 bg-indigo-600 text-white px-4 py-2 rounded shadow hover:bg-indigo-500 disabled:opacity-50"
                    disabled={loading}
                  >
                    {loading ? 'Updating...' : 'Update Subject'}
                  </button>
                  <button 
                    onClick={closeModal}
                    className="bg-gray-600 text-white px-4 py-2 rounded shadow hover:bg-gray-500 disabled:opacity-50"
                    disabled={loading}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}