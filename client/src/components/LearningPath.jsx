import React, { useState } from 'react';

const LearningPath = () => {
    const [weakTopics, setWeakTopics] = useState('');
    const [roadmap, setRoadmap] = useState([]);
    const [loading, setLoading] = useState(false);

    const handleGenerate = async () => {
        setLoading(true);
        try {
            const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/roadmap/generate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ weakTopics })
            });
            const data = await response.json();
            setRoadmap(data);
        } catch (error) {
            console.error('Error generating roadmap:', error);
            alert('Failed to generate roadmap');
        } finally {
            setLoading(false);
        }
    };

    const watchLecture = (query) => {
        window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(query + ' tutorial')}`, '_blank');
    };

    return (
        <div className="min-h-screen bg-gray-50 p-8 flex flex-col items-center">
            <h1 className="text-3xl font-bold mb-8 text-blue-800">Your Personalized Learning Roadmap</h1>

            <div className="bg-white p-6 rounded-lg shadow-md w-full max-w-2xl mb-8">
                <label className="block text-gray-700 font-bold mb-2">Weak Topics / Areas to Improve:</label>
                <textarea
                    className="w-full border p-2 rounded mb-4 h-24"
                    placeholder="e.g. Dynamic Programming, System Design, Graph Algorithms..."
                    value={weakTopics}
                    onChange={(e) => setWeakTopics(e.target.value)}
                />
                <button
                    onClick={handleGenerate}
                    disabled={loading}
                    className={`w-full py-3 rounded text-white font-bold ${loading ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}`}
                >
                    {loading ? 'Generating Path with AI...' : 'Generate Roadmap'}
                </button>
            </div>

            <div className="w-full max-w-3xl">
                {roadmap.length > 0 && (
                    <div className="relative border-l-4 border-blue-500 ml-4 pl-8 space-y-8">
                        {roadmap.map((step, index) => (
                            <div key={index} className="relative bg-white p-6 rounded shadow hover:shadow-lg transition">
                                {/* Timeline Dot */}
                                <div className="absolute -left-12 top-6 w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold">
                                    {step.week}
                                </div>
                                <h2 className="text-xl font-bold text-gray-800 mb-2">Week {step.week}: {step.topic}</h2>
                                <p className="text-gray-600 mb-4">{step.description}</p>
                                <button
                                    onClick={() => watchLecture(step.searchQuery || step.topic)}
                                    className="bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded flex items-center gap-2"
                                >
                                    <span>▶</span> Watch Lecture
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default LearningPath;
