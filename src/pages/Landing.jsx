import React from 'react';
import { Link } from 'react-router-dom';
import Layout from '../js/Layout';
import { Toaster } from 'react-hot-toast';

const profileURL =
  'https://scontent.fmnl13-4.fna.fbcdn.net/v/t39.30808-6/475442453_1009733060978697_7351531943812335076_n.jpg?_nc_cat=107&ccb=1-7&_nc_sid=a5f93a&_nc_eui2=AeGtLgiqphhiZG_hSJmdvtVcFBXqNLo2DUwUFeo0ujYNTMLYfhjOQ1hT6tXQt9p7QNZ7PYt2WU4Onhase5KchcNY&_nc_ohc=8LXckf1NKAkQ7kNvwHHZbWJ&_nc_oc=AdlLCYm1C_dmPi3XrkaIQ6fTHG4yZ6e5uznD_fkHgCQGaP3c6W2bO6_IgJJwbnuy4kULJZrg401kGjrEtJnwkkov&_nc_zt=23&_nc_ht=scontent.fmnl13-4.fna&_nc_gid=NtxfefJm6n5kNRj3voPFKQ&oh=00_AfmRNHL1OfRF-AomZR7OQZjZewvNH0Zz52L9VSaLgUatMg&oe=6934135F';

export default function Landing() {
  return (
    <Layout>
      <Toaster />
      <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-gray-800 flex items-center justify-center p-6">
        
        <div className="max-w-md w-full bg-gray-900/70 backdrop-blur-2xl border border-gray-700 rounded-3xl shadow-2xl p-10 flex flex-col items-center gap-6">
          
          {/* Profile */}
          <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-gray-600 shadow-lg">
            <img src={profileURL} alt="Profile" className="w-full h-full object-cover" />
          </div>

          {/* Name */}
          <h2 className="text-3xl font-bold text-white tracking-wide text-center">
            Adrian Caballero
          </h2>

          {/* About Me */}
          <div className="bg-white/5 p-4 rounded-xl border border-gray-700 shadow-inner">
            <p className="text-gray-300 text-sm leading-relaxed text-center">
              I’m Adrian Caballero, a motivated and disciplined individual who values growth,
              responsibility, and professionalism. I strive to improve myself daily and deliver
              quality in everything I do.
            </p>
          </div>

          {/* Navigation Section */}
          <div className="w-full mt-4">
            <h3 className="text-sm text-gray-500 mb-3 tracking-wide text-center">
              Quick Navigation
            </h3>

            <div className="grid grid-cols-1 gap-3">

              <Link
                to="/students"
                className="py-3 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-gray-700 text-white text-center transition font-medium shadow-sm"
              >
                Students
              </Link>

              <Link
                to="/subjects"
                className="py-3 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-gray-700 text-white text-center transition font-medium shadow-sm"
              >
                Subjects
              </Link>

              <Link
                to="/grades"
                className="py-3 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-gray-700 text-white text-center transition font-medium shadow-sm"
              >
                Grades
              </Link>

            </div>
          </div>
        
        </div>
      </div>
    </Layout>
  );
}
