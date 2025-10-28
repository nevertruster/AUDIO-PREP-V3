import React, { useState, useEffect, useRef } from 'react';
import useStore from '../../store/useStore';
import type { ChatMessage } from '../../types';
import Button from '../common/Button';
import Card from '../common/Card'; // Import Card for full page view

const MessageRenderer: React.FC<{ text: string, currentUser?: any }> = ({ text, currentUser }) => {
    const parts = text.split(/(@[\w\s]+)/g);
    return (
        <p className="text-sm" style={{ color: 'inherit' }}>
            {parts.map((part, i) => {
                if (part.startsWith('@')) {
                    const isCurrentUserMention = currentUser && part.substring(1) === (currentUser.displayName || currentUser.email);
                    return (
                        <strong key={i} className={`rounded px-1 ${isCurrentUserMention ? 'bg-yellow-400 text-black' : 'text-accent'}`}>
                            {part}
                        </strong>
                    );
                }
                return part;
            })}
        </p>
    );
};

const ChatView: React.FC = () => { // Renamed from Chat to ChatView
    const { chatMessages, setChatMessages, currentUser, addNotification, activeProjectId, staff } = useStore();
    const [newMessage, setNewMessage] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [chatMessages]);

    const handleSendMessage = () => {
        if (!newMessage.trim() || !currentUser) return;

        const mentionRegex = /@([\w\s]+)/g;
        const mentions = new Set<string>();
        let match;
        while ((match = mentionRegex.exec(newMessage)) !== null) {
            const mentionedName = match[1].trim();
            const mentionedUser = staff.find(s => s.id === mentionedName);
            if (mentionedUser && mentionedUser.id !== currentUser.uid) {
                mentions.add(mentionedUser.id);
            }
        }

        const message: ChatMessage = {
            id: Date.now().toString(),
            authorId: currentUser.uid,
            authorName: currentUser.displayName || currentUser.email || 'Anonymous',
            text: newMessage.trim(),
            timestamp: Date.now(),
            mentions: Array.from(mentions),
        };

        // Create notifications for mentioned users
        mentions.forEach(userId => {
            addNotification({
                message: `${message.authorName} mentioned you in the project chat.`,
                projectId: activeProjectId || '',
                link: '/personnel', // Consider changing this link if chat is a separate view
                forUserId: userId,
            });
        });

        setChatMessages(prev => [...prev, message]);
        setNewMessage('');
    };
    
    const handleMentionClick = (name: string) => {
        setNewMessage(prev => `${prev}@${name} `);
    };

    return (
        <Card className="flex flex-col h-full"> {/* Added Card for full page view */}
            <h2 className="text-2xl font-bold mb-4 neon-accent">Team Chat</h2> {/* Increased heading size */}
            <div className="bg-inner-component flex-1 p-4 rounded-t-lg overflow-y-auto flex flex-col space-y-4"> {/* flex-1 to take available height */}
                {chatMessages.sort((a, b) => a.timestamp - b.timestamp).map(msg => {
                    const isCurrentUser = msg.authorId === currentUser?.uid;
                    return (
                        <div key={msg.id} className={`flex flex-col ${isCurrentUser ? 'items-end' : 'items-start'}`}>
                            <div className={`max-w-xs p-3 rounded-lg ${isCurrentUser ? 'bg-accent' : 'bg-component'}`} style={{color: isCurrentUser ? 'var(--button-text-color)' : 'var(--text-dark)'}}>
                               <MessageRenderer text={msg.text} currentUser={currentUser} />
                            </div>
                            <p className="text-xs text-secondary mt-1 px-1">
                                {isCurrentUser ? 'You' : msg.authorName} - {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                        </div>
                    );
                })}
                <div ref={messagesEndRef} />
            </div>
            <div className="p-2 bg-inner-component rounded-b-lg"> {/* Added rounded-b-lg */}
                <div className="flex flex-wrap gap-2 mb-2">
                    {staff.filter(s => s.id !== currentUser?.uid).map(s => (
                        <button 
                            key={s.id}
                            onClick={() => handleMentionClick(s.name)}
                            className="flex items-center gap-1.5 bg-component hover:bg-accent hover:text-white text-xs text-secondary px-2 py-1 rounded-full transition-colors"
                        >
                            {s.photoURL ? (
                                <img src={s.photoURL} className="w-4 h-4 rounded-full"/>
                            ) : (
                                <div className="w-4 h-4 rounded-full" style={{backgroundColor: s.color || '#6b7280'}}></div>
                            )}
                            {s.name}
                        </button>
                    ))}
                </div>
                <div className="flex">
                    <input 
                        type="text"
                        value={newMessage}
                        onChange={e => setNewMessage(e.target.value)}
                        onKeyPress={e => e.key === 'Enter' && handleSendMessage()}
                        placeholder="Type a message... @mention someone"
                        className="w-full input-field"
                    />
                    <Button onClick={handleSendMessage} className="ml-2">Send</Button>
                </div>
            </div>
        </Card>
    );
};

export default ChatView;
