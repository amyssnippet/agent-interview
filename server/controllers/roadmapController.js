const { generateRoadmap } = require('../services/AiService');

exports.generate = async (req, res) => {
    try {
        const { weakTopics } = req.body;
        // Allow empty topics, assuming general roadmap
        const topics = weakTopics || 'General Full Stack Development';

        const roadmap = await generateRoadmap(topics);
        res.json(roadmap);
    } catch (error) {
        console.error('Controller error:', error);
        res.status(500).json({ error: 'Failed to generate roadmap' });
    }
};
