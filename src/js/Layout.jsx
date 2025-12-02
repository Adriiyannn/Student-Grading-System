import React from 'react';

export default function Layout({ children }) {
  return (
    <div className="min-h-screen flex bg-gray-900 text-white">
      {/* Sidebar */}
      <aside className="w-72 bg-gray-800 border-r border-gray-700 hidden md:flex flex-col shadow-lg">
        <div className="px-6 py-5 border-b border-gray-700 flex items-center space-x-3">
          {/* Logo placeholder */}
          <img
            src="https://scontent.fmnl13-4.fna.fbcdn.net/v/t39.30808-6/475442453_1009733060978697_7351531943812335076_n.jpg?_nc_cat=107&ccb=1-7&_nc_sid=a5f93a&_nc_eui2=AeGtLgiqphhiZG_hSJmdvtVcFBXqNLo2DUwUFeo0ujYNTMLYfhjOQ1hT6tXQt9p7QNZ7PYt2WU4Onhase5KchcNY&_nc_ohc=8LXckf1NKAkQ7kNvwHHZbWJ&_nc_oc=AdlLCYm1C_dmPi3XrkaIQ6fTHG4yZ6e5uznD_fkHgCQGaP3c6W2bO6_IgJJwbnuy4kULJZrg401kGjrEtJnwkkov&_nc_zt=23&_nc_ht=scontent.fmnl13-4.fna&_nc_gid=NtxfefJm6n5kNRj3voPFKQ&oh=00_AfmRNHL1OfRF-AomZR7OQZjZewvNH0Zz52L9VSaLgUatMg&oe=6934135F"
            alt="Logo"
            className="w-10 h-10 rounded-full object-cover border border-gray-600"
          />
          <div>
            <h1 className="text-lg font-semibold text-white">Student Grading</h1>
            <p className="text-xs text-gray-400 mt-1">Admin Panel</p>
          </div>
        </div>

        <nav className="flex-1 px-2 py-4 space-y-1">
          <a href="/" className="block px-4 py-2 rounded-md text-sm text-gray-300 hover:bg-gray-700">Dashboard</a>
          <a href="/students" className="block px-4 py-2 rounded-md text-sm text-gray-300 hover:bg-gray-700">Students</a>
          <a href="/subjects" className="block px-4 py-2 rounded-md text-sm text-gray-300 hover:bg-gray-700">Subjects</a>
          <a href="/grades" className="block px-4 py-2 rounded-md text-sm text-gray-300 hover:bg-gray-700">Grades</a>
        </nav>
      </aside>

      {/* Main content */}
      <div className="flex-1 min-h-screen flex flex-col bg-gray-900">
        {/* Mobile Header */}
        <header className="md:hidden bg-gray-800 border-b border-gray-700 px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <img
                src="https://scontent.fmnl13-4.fna.fbcdn.net/v/t39.30808-6/475442453_1009733060978697_7351531943812335076_n.jpg?_nc_cat=107&ccb=1-7&_nc_sid=a5f93a&_nc_eui2=AeGtLgiqphhiZG_hSJmdvtVcFBXqNLo2DUwUFeo0ujYNTMLYfhjOQ1hT6tXQt9p7QNZ7PYt2WU4Onhase5KchcNY&_nc_ohc=8LXckf1NKAkQ7kNvwHHZbWJ&_nc_oc=AdlLCYm1C_dmPi3XrkaIQ6fTHG4yZ6e5uznD_fkHgCQGaP3c6W2bO6_IgJJwbnuy4kULJZrg401kGjrEtJnwkkov&_nc_zt=23&_nc_ht=scontent.fmnl13-4.fna&_nc_gid=NtxfefJm6n5kNRj3voPFKQ&oh=00_AfmRNHL1OfRF-AomZR7OQZjZewvNH0Zz52L9VSaLgUatMg&oe=6934135F"
                alt="Logo"
                className="w-7 h-7 rounded-full object-cover border border-gray-600"
              />
              <span className="text-sm font-semibold text-white">Student Grading</span>
            </div>
            <div className="text-sm text-gray-400">Admin</div>
          </div>
        </header>

        {/* Main area */}
        <main className="flex-1 px-6 py-8 bg-gray-900">
          <div className="max-w-7xl mx-auto w-full">{children}</div>
        </main>
      </div>
    </div>
  );
}
