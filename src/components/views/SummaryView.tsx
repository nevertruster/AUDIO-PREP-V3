
import React, { useState, useCallback } from 'react';
import { GoogleGenAI } from '@google/genai';
import useStore from '../../store/useStore';
import type { Units } from '../../types';
import Card from '../common/Card';
import Button from '../common/Button';

// A simple component to show a loading state
const LoadingSpinner = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent"></div>
        <p className="ml-4 text-secondary">AI is analyzing your project...</p>
    </div>
);

// A simple pre-formatted text renderer that respects line breaks and spacing
const SummaryRenderer: React.FC<{ content: string }> = ({ content }) => {
    return (
        <pre className="text-secondary leading-relaxed whitespace-pre-wrap font-sans">
            {content}
        </pre>
    );
};

const SummaryIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-full w-full" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
         <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
         <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 18.657l-2.829-2.828" />
         <path strokeLinecap="round" strokeLinejoin="round" d="M12.5 4.5l-1-1 1-1" transform="translate(4,4) scale(0.6)"/>
         <path strokeLinecap="round" strokeLinejoin="round" d="M15.5 4.5l1-1 -1-1" transform="translate(4,4) scale(0.6)"/>
    </svg>
);


const SummaryView: React.FC = () => {
    const { summary, setSummary, eventData, equipment, racks, stageplotHistory, diagramHistory, contacts, attachments, addToast } = useStore();
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const generateSummary = useCallback(async () => {
        setIsLoading(true);
        setError('');
        
        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

            // Filter equipment to only include used items to keep the prompt lean
            const usedEquipment: typeof equipment = {};
            for (const mainCat in equipment) {
                for (const subCat in equipment[mainCat]) {
                    const items = equipment[mainCat][subCat].filter(item => {
                        if (typeof item.units === 'number') return item.units > 0;
                        return Object.values(item.units as Units).some((u: number) => u > 0);
                    });
                    if (items.length > 0) {
                        if (!usedEquipment[mainCat]) usedEquipment[mainCat] = {};
                        usedEquipment[mainCat][subCat] = items;
                    }
                }
            }

            const projectData = {
                eventData,
                usedEquipment,
                racks,
                stageplot: stageplotHistory.present,
                diagram: diagramHistory.present,
                contacts,
                attachments
            };
            
            const systemInstruction = `You are a world-class senior production manager. Your task is to generate a concise, professional summary report of a live event based on the provided JSON data. The output should be plain text, using headings, bullet points (-), and line breaks for readability.

Follow these instructions:
1.  **Overall Summary:** Start with a brief overview of the event, mentioning the name, location, and key dates.
2.  **Key Personnel:** List the main contacts provided under a "Key Personnel" heading.
3.  **Equipment Highlights:** Do NOT list every single piece of gear. Instead, provide a high-level overview under an "Equipment Highlights" heading. Mention the total number of wireless systems, microphones, or any particularly large or complex parts of the inventory. Point out potential areas of concern.
4.  **Rack & Power Analysis:** Summarize the rack configurations under a "Rack & Power Analysis" heading. Mention the total number of racks and their primary purpose. Highlight the total estimated power draw and weight if the data is available.
5.  **Stage & Patching:** Analyze the stage plot and channel list under a "Stage & Patching" heading. Mention the total number of input channels required. Note if there are multiple bands or complex subbox patching schemes.
6.  **Interconnection:** Briefly describe the signal flow diagram if available under an "Interconnection" heading.
7.  **Final Insights:** Conclude with 2-3 bullet points (using '-') of actionable insights or recommendations under a "Final Insights" heading. For example: "- The stage plot indicates a high channel count; verify console compatibility."`;

            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: `Generate a summary report for the following project data:\n\n${JSON.stringify(projectData, null, 2)}`,
                config: {
                    systemInstruction,
                }
            });

            setSummary(response.text);
            addToast('AI summary generated successfully.', 'success');

        } catch (e) {
            console.error("Error generating summary:", e);
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(errorMessage);
            addToast(errorMessage, 'error');
            setSummary('');
        } finally {
            setIsLoading(false);
        }
    }, [eventData, equipment, racks, stageplotHistory.present, diagramHistory.present, contacts, attachments, addToast, setSummary]);

    const renderContent = () => {
        if (isLoading) {
            return <LoadingSpinner />;
        }
        if (error) {
            return (
                <div className="text-center py-10 text-red-500">
                    <h3 className="text-lg font-bold">Failed to Generate Summary</h3>
                    <p className="mt-2">{error}</p>
                </div>
            );
        }
        if (!summary) {
            return (
                 <div className="text-center py-16 px-6">
                    <div className="mx-auto h-16 w-16 text-secondary opacity-50">
                        <SummaryIcon />
                    </div>
                    <h3 className="mt-4 text-lg font-semibold text-primary">Ready to Analyze</h3>
                    <p className="mt-2 text-sm text-secondary">Click the "Generate Summary" button to have AI create a report of your current project state.</p>
                </div>
            );
        }
        return <SummaryRenderer content={summary} />;
    };


    return (
        <Card>
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold neon-accent">AI Project Summary</h2>
                <div className="flex gap-2">
                    {summary && <Button onClick={() => setSummary('')} className="!bg-red-600 hover:!bg-red-700">Clear</Button>}
                    <Button onClick={generateSummary} disabled={isLoading}>
                        {isLoading ? 'Generating...' : 'Generate Summary'}
                    </Button>
                </div>
            </div>
            
            <div className="p-6 bg-inner-component rounded-lg min-h-[500px]">
                {renderContent()}
            </div>
        </Card>
    );
};

export default SummaryView;
