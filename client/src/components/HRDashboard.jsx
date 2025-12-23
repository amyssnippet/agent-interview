import React, { useEffect, useState } from 'react';

const HRDashboard = () => {
    const [submissions, setSubmissions] = useState([]);
    const [selectedSubmission, setSelectedSubmission] = useState(null);

    useEffect(() => {
        fetchSubmissions();
    }, []);

    const fetchSubmissions = async () => {
        try {
            const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/submissions`);
            if (response.ok) {
                const data = await response.json();
                setSubmissions(data);
            }
        } catch (error) {
            console.error('Error fetching submissions:', error);
        }
    };

    const isSuspicious = (submission) => {
        return (submission.tabSwitches > 3 || submission.pasteCount > 2);
    };

    return (
        <div className="flex h-screen bg-gray-100 p-8">
            <div className="w-1/2 pr-4 overflow-y-auto">
                <h1 className="text-2xl font-bold mb-4 text-gray-800">HR Dashboard - Candidate Submissions</h1>
                <table className="min-w-full bg-white shadow rounded-lg overflow-hidden">
                    <thead className="bg-gray-200 text-gray-700">
                        <tr>
                            <th className="py-2 px-4 text-left">Candidate</th>
                            <th className="py-2 px-4 text-left">Status</th>
                            <th className="py-2 px-4 text-left">AI Score</th>
                            <th className="py-2 px-4 text-left">Suspicion</th>
                        </tr>
                    </thead>
                    <tbody>
                        {submissions.map((sub) => (
                            <tr
                                key={sub.id}
                                onClick={() => setSelectedSubmission(sub)}
                                className={`cursor-pointer hover:bg-gray-50 border-b ${isSuspicious(sub) ? 'bg-red-100 hover:bg-red-200' : ''}`}
                            >
                                <td className="py-2 px-4">{sub.user ? sub.user.email : 'Unknown User'}</td>
                                <td className="py-2 px-4">{sub.status}</td>
                                <td className="py-2 px-4">{sub.aiScore !== null ? sub.aiScore : 'N/A'}</td>
                                <td className="py-2 px-4 text-sm">
                                    {sub.suspicionScore > 0 && (
                                        <span className="text-red-600 font-bold">
                                            High ({(sub.suspicionScore * 100).toFixed(0)}%)
                                        </span>
                                    )}
                                    {sub.suspicionScore === 0 && <span className="text-green-600">Low</span>}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="w-1/2 pl-4 border-l border-gray-300">
                {selectedSubmission ? (
                    <div className="bg-white p-6 rounded shadow h-full overflow-y-auto">
                        <h2 className="text-xl font-bold mb-4">Detailed View</h2>
                        <div className="mb-4">
                            <p><strong>Candidate:</strong> {selectedSubmission.user?.email}</p>
                            <p><strong>Language:</strong> {selectedSubmission.language}</p>
                            <p><strong>Tab Switches:</strong> {selectedSubmission.tabSwitches}</p>
                            <p><strong>Paste Count:</strong> {selectedSubmission.pasteCount}</p>
                        </div>
                        <div className="mb-4">
                            <h3 className="font-bold mb-2">Code:</h3>
                            <pre className="bg-gray-900 text-green-400 p-4 rounded overflow-auto h-64 text-sm">
                                <code>{selectedSubmission.code}</code>
                            </pre>
                        </div>
                        {/* 
                           AI Feedback would typically be part of the submission model if saved.
                           Assuming 'aiScore' or similar logic can be detailed here.
                        */}
                    </div>
                ) : (
                    <div className="flex items-center justify-center h-full text-gray-500">
                        Select a submission to view details
                    </div>
                )}
            </div>
        </div>
    );
};

export default HRDashboard;
