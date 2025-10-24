import React, { useState, useEffect, useRef } from 'react';
import useStore from '../../store/useStore';
import type { ChatMessage } from '../../types';
import Button from '../common/Button';

const Chat: React.FC = () => {
    const { chatMessages, setChatMessages, currentUser, addNotification, activeProjectId } = useStore();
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

        const message: ChatMessage = {
            id: Date.now().toString(),
            authorId: currentUser.uid,
            authorName: currentUser.displayName || currentUser.email || 'Anonymous',
            text: newMessage.trim(),
            timestamp: Date.now(),
        };

        setChatMessages(prev => [...prev, message]);
        setNewMessage('');
        if (activeProjectId) {
            addNotification({
                message: `New message from ${message.authorName}: "${message.text.substring(0, 30)}..."`,
                projectId: activeProjectId,
                link: '/personnel'
            });
        }
    };

    return (
        <div>
            <h2 className="text-xl font-bold mb-4 text-primary">Team Chat</h2>
            <div className="bg-inner-component h-64 p-4 rounded-t-lg overflow-y-auto flex flex-col space-y-4">
                {chatMessages.sort((a, b) => a.timestamp - b.timestamp).map(msg => {
                    const isCurrentUser = msg.authorId === currentUser?.uid;
                    return (
                        <div key={msg.id} className={`flex flex-col ${isCurrentUser ? 'items-end' : 'items-start'}`}>
                            <div className={`max-w-xs p-3 rounded-lg ${isCurrentUser ? 'bg-accent text-white' : 'bg-component'}`}>
                                <p className="text-sm" style={{ color: isCurrentUser ? 'white' : 'var(--text-dark)' }}>{msg.text}</p>
                            </div>
                            <p className="text-xs text-secondary mt-1 px-1">
                                {isCurrentUser ? 'You' : msg.authorName} - {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                        </div>
                    );
                })}
                <div ref={messagesEndRef} />
            </div>
            <div className="flex bg-inner-component p-2 rounded-b-lg">
                <input 
                    type="text"
                    value={newMessage}
                    onChange={e => setNewMessage(e.target.value)}
                    onKeyPress={e => e.key === 'Enter' && handleSendMessage()}
                    placeholder="Type a message..."
                    className="w-full input-field"
                />
                <Button onClick={handleSendMessage} className="ml-2">Send</Button>
            </div>
        </div>
    );
};

export default Chat;
