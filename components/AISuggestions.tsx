import React, { useMemo } from 'react';
import Loader from './Loader';
import { WandIcon } from './icons';

interface AISuggestionsProps {
    suggestion: string;
    isLoading: boolean;
}

const parseInlineMarkdown = (text: string): React.ReactNode => {
    // This regex will find **bold**, *italic*, and `code` text.
    const parts = text.split(/(\*\*.*?\*\*|\*.*?\*|`.*?`)/g);

    return (
        <>
            {parts.filter(part => part.length > 0).map((part, index) => {
                if (part.startsWith('**') && part.endsWith('**')) {
                    return <strong key={index}>{part.slice(2, -2)}</strong>;
                }
                if (part.startsWith('*') && part.endsWith('*')) {
                    return <em key={index}>{part.slice(1, -1)}</em>;
                }
                if (part.startsWith('`') && part.endsWith('`')) {
                    return <code key={index} className="bg-gray-900 text-purple-300 px-1.5 py-0.5 rounded-md font-mono text-sm">{part.slice(1, -1)}</code>;
                }
                return part;
            })}
        </>
    );
};

const formatMarkdown = (text: string): React.ReactNode[] => {
    if (!text) return [];

    const lines = text.split('\n');
    const elements: React.ReactNode[] = [];
    let listItems: string[] = [];
    let listType: 'ul' | 'ol' | null = null;

    const flushList = () => {
        if (listItems.length > 0) {
            const listKey = `${listType}-${elements.length}`;
            if (listType === 'ul') {
                elements.push(
                    <ul key={listKey} className="list-disc list-inside space-y-2 my-3 pl-4">
                        {listItems.map((item, i) => <li key={`${listKey}-${i}`}>{parseInlineMarkdown(item)}</li>)}
                    </ul>
                );
            } else if (listType === 'ol') {
                 elements.push(
                    <ol key={listKey} className="list-decimal list-inside space-y-2 my-3 pl-4">
                        {listItems.map((item, i) => <li key={`${listKey}-${i}`}>{parseInlineMarkdown(item)}</li>)}
                    </ol>
                );
            }
            listItems = [];
            listType = null;
        }
    };

    lines.forEach((line, index) => {
        const trimmedLine = line.trim();

        const isUnorderedListItem = trimmedLine.startsWith('- ') || trimmedLine.startsWith('* ');
        const isOrderedListItem = /^\d+\.\s/.test(trimmedLine);

        if (isUnorderedListItem) {
            if (listType !== 'ul') {
                flushList();
                listType = 'ul';
            }
            listItems.push(trimmedLine.substring(2));
        } else if (isOrderedListItem) {
            if (listType !== 'ol') {
                flushList();
                listType = 'ol';
            }
            listItems.push(trimmedLine.replace(/^\d+\.\s/, ''));
        } else {
            flushList(); 
            if (trimmedLine.startsWith('### ')) {
                elements.push(<h3 key={index} className="text-xl font-bold text-purple-400 mt-4 mb-2">{parseInlineMarkdown(trimmedLine.substring(4))}</h3>);
            } else if (trimmedLine.startsWith('## ')) {
                elements.push(<h2 key={index} className="text-2xl font-bold text-purple-300 mt-5 mb-2">{parseInlineMarkdown(trimmedLine.substring(3))}</h2>);
            } else if (trimmedLine.startsWith('# ')) {
                elements.push(<h1 key={index} className="text-3xl font-bold text-purple-200 mt-6 mb-3">{parseInlineMarkdown(trimmedLine.substring(2))}</h1>);
            } else if (trimmedLine.length > 0) {
                elements.push(<p key={index} className="my-2 text-gray-300 leading-relaxed">{parseInlineMarkdown(trimmedLine)}</p>);
            }
        }
    });

    flushList();
    return elements;
};

const AISuggestions: React.FC<AISuggestionsProps> = ({ suggestion, isLoading }) => {
    
    const formattedSuggestion = useMemo(() => formatMarkdown(suggestion), [suggestion]);

    return (
        <div className="bg-gray-800 p-6 rounded-xl shadow-lg">
            <div className="flex items-center gap-3 border-b border-gray-700 pb-4 mb-4">
                <WandIcon className="h-8 w-8 text-purple-400" />
                <h2 className="text-2xl font-bold text-gray-100">AI Coach Analysis</h2>
            </div>
            {isLoading && <Loader message="AI Coach is analyzing your stats..." />}
            {!isLoading && suggestion && (
                <div>
                    <p className="text-sm text-gray-500 italic mb-4">Note: These suggestions are AI-generated and should be used as a guide. They may not always be perfect.</p>
                    <div className="text-gray-300 space-y-2">
                        {formattedSuggestion}
                    </div>
                </div>
            )}
             {!isLoading && !suggestion && (
                <div className="text-center py-10 text-gray-400">
                    <p>Your personalized analysis will appear here once you submit a handle.</p>
                </div>
            )}
        </div>
    );
};

export default AISuggestions;