import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import IDE from './components/IDE';
import HRDashboard from './components/HRDashboard';

import LearningPath from './components/LearningPath';

function App() {
  return (
    <Router>
      <div className="flex flex-col h-screen">
        {/* Simple Nav for Demo */}
        <nav className="bg-gray-800 text-white p-2 flex gap-4 text-sm px-8 items-center">
          <span className="font-bold text-lg mr-4">Agent Interview</span>
          <Link to="/" className="hover:underline">Candidate IDE</Link>
          <Link to="/hr" className="hover:underline">HR Dashboard</Link>
          <Link to="/learning" className="hover:underline text-yellow-300">Learning Path</Link>
        </nav>

        <Routes>
          <Route path="/" element={<IDE />} />
          <Route path="/hr" element={<HRDashboard />} />
          <Route path="/learning" element={<LearningPath />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
