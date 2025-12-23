import React, { useState, useEffect, useRef } from 'react';
import Editor from '@monaco-editor/react';
import { io } from 'socket.io-client';

const socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000');

const IDE = () => {
    const [code, setCode] = useState('// Write your code here...');
    const [metrics, setMetrics] = useState({
        tabSwitches: 0,
        pasteCount: 0,
        keystrokeTimestamps: [],
    });
    const [isRecording, setIsRecording] = useState(false);
    const mediaRecorderRef = useRef(null);
    const editorRef = useRef(null);

    // Socket Setup
    useEffect(() => {
        socket.on('connect', () => {
            console.log('Connected to socket server');
        });

        socket.on('audio-response', async (data) => {
            console.log('Received audio response');
            // Play audio
            const audioBlob = new Blob([new Uint8Array(data.audio)], { type: 'audio/mp3' });
            const audioUrl = URL.createObjectURL(audioBlob);
            const audio = new Audio(audioUrl);
            await audio.play();
        });

        return () => {
            socket.off('connect');
            socket.off('audio-response');
        };
    }, []);

    // Sync Code with Backend for Context
    useEffect(() => {
        socket.emit('update-code', code);
    }, [code]);

    // Track Tab Switches (Window Blur)
    useEffect(() => {
        const handleBlur = () => {
            setMetrics((prev) => ({
                ...prev,
                tabSwitches: prev.tabSwitches + 1,
            }));
            console.log('Tab switch detected!');
        };

        window.addEventListener('blur', handleBlur);
        return () => {
            window.removeEventListener('blur', handleBlur);
        };
    }, []);

    const handleEditorDidMount = (editor, monaco) => {
        editorRef.current = editor;

        // Track Paste Events
        editor.onDidPaste((e) => {
            setMetrics((prev) => ({
                ...prev,
                pasteCount: prev.pasteCount + 1,
            }));
            console.log('Paste detected! Range:', e.range);
        });

        // Track Keystrokes
        editor.onKeyDown((e) => {
            setMetrics((prev) => ({
                ...prev,
                keystrokeTimestamps: [...prev.keystrokeTimestamps, Date.now()],
            }));
        });
    };

    const toggleRecording = async () => {
        if (isRecording) {
            // Stop Recording
            mediaRecorderRef.current.stop();
            setIsRecording(false);
            socket.emit('end-audio');
        } else {
            // Start Recording
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                mediaRecorderRef.current = new MediaRecorder(stream, { mimeType: 'audio/webm' }); /* Chrome defaults to webm */

                socket.emit('start-audio');

                mediaRecorderRef.current.ondataavailable = (event) => {
                    if (event.data.size > 0) {
                        socket.emit('audio-stream', event.data);
                    }
                };

                mediaRecorderRef.current.start(250); // Send chunks every 250ms
                setIsRecording(true);
            } catch (err) {
                console.error('Error accessing microphone:', err);
                alert('Could not access microphone.');
            }
        }
    };

    const handleSubmit = async () => {
        const payload = {
            code,
            metrics,
            language: 'javascript', // Default for now
            // userId and assessmentId would typically come from props or context
            userId: 'test-user-id',
            assessmentId: 'test-assessment-id'
        };

        console.log('Submitting payload:', payload);

        try {
            const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/submissions`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            });

            if (response.ok) {
                alert('Submission successful!');
            } else {
                alert('Submission failed (Endpoint might not exist yet).');
            }
        } catch (error) {
            console.error('Error submitting:', error);
            alert('Error submitting code.');
        }
    };

    return (
        <div className="flex flex-col h-screen bg-gray-900 text-white">
            <div className="flex justify-between items-center p-4 bg-gray-800 border-b border-gray-700">
                <h1 className="text-xl font-bold">Agent Interview IDE</h1>
                <div className="flex gap-4 text-sm items-center">
                    <button
                        onClick={toggleRecording}
                        className={`px-4 py-2 rounded font-bold ${isRecording ? 'bg-red-600 animate-pulse' : 'bg-green-600'}`}
                    >
                        {isRecording ? 'Stop Interview' : 'Start Interview'}
                    </button>
                    <span>Tab Switches: {metrics.tabSwitches}</span>
                    <span>Pastes: {metrics.pasteCount}</span>
                    <button
                        onClick={handleSubmit}
                        className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded"
                    >
                        Submit Code
                    </button>
                </div>
            </div>
            <div className="flex-grow">
                <Editor
                    height="100%"
                    defaultLanguage="javascript"
                    defaultValue="// Write your code here..."
                    theme="vs-dark"
                    value={code}
                    onChange={(value) => setCode(value)}
                    onMount={handleEditorDidMount}
                    options={{
                        minimap: { enabled: false },
                        fontSize: 14,
                    }}
                />
            </div>
        </div>
    );
};

export default IDE;
