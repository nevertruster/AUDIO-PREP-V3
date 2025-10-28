import React, { useState, useMemo } from 'react';
import useStore from '../../store/useStore';
import type { CalendarEvent } from '../../types';
import Button from '../common/Button';
import ExternalEventModal from './ExternalEventModal';

import type { Technician } from '../../types';

const PersonalCalendar: React.FC<{ technician?: Technician | null }> = ({ technician }) => {
    const { projects, updateTechnicianProfile, currentUser } = useStore();
    const [currentDate, setCurrentDate] = useState(new Date());
    const [isModalOpen, setModalOpen] = useState(false);
    const [editingEvent, setEditingEvent] = useState<Partial<CalendarEvent> | null>(null);

    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();

    const changeMonth = (offset: number) => {
        setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + offset, 1));
    };

    const allEvents = useMemo(() => {
        if (!technician) return [];

        // Get internal projects where the user is staffed
        const internalEvents: CalendarEvent[] = projects
            .filter(p => !p.isArchived && p.data.staff?.some(s => s.id === technician.id))
            .map(p => ({
                id: `proj-${p.id}`,
                title: p.name,
                startDate: p.data.eventData.prepDate,
                endDate: p.data.eventData.eventEndDate || p.data.eventData.showDate,
                isInternal: true,
            }));

        // Get external events from the technician's profile
        const externalEvents = (technician.externalEvents || []).map(e => ({...e, isInternal: false}));

        return [...internalEvents, ...externalEvents];
    }, [projects, technician]);

    const calendarGrid = useMemo(() => {
        const grid = [];
        const startingDay = firstDayOfMonth.getDay();
        const totalSlots = startingDay + daysInMonth;

        for (let i = 0; i < totalSlots; i++) {
            if (i < startingDay) {
                grid.push({ day: null, events: [] });
            } else {
                const day = i - startingDay + 1;
                const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
                const dayStart = date.setHours(0, 0, 0, 0);
                const dayEnd = date.setHours(23, 59, 59, 999);

                const eventsForDay = allEvents.filter(e => {
                    const eventStart = new Date(e.startDate).setHours(0,0,0,0);
                    const eventEnd = new Date(e.endDate).setHours(23,59,59,999);
                    return dayStart <= eventEnd && dayEnd >= eventStart;
                });

                grid.push({ day, events: eventsForDay });
            }
        }
        return grid;
    }, [currentDate, allEvents]);

    const handleSaveEvent = (event: Omit<CalendarEvent, 'id'> & { id?: string }) => {
        if (!currentUser || !technician) return;

        const existingEvents = technician.externalEvents || [];
        let updatedEvents;

        if (event.id) { // Editing existing event
            updatedEvents = existingEvents.map(e => e.id === event.id ? { ...e, ...event } : e);
        } else { // Adding new event
            updatedEvents = [...existingEvents, { ...event, id: Date.now().toString() }];
        }
        
        updateTechnicianProfile(technician.id, { externalEvents: updatedEvents });
    };

    const handleDeleteEvent = (eventId: string) => {
        if (!currentUser || !technician) return;
        const updatedEvents = (technician.externalEvents || []).filter(e => e.id !== eventId);
        updateTechnicianProfile(technician.id, { externalEvents: updatedEvents });
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold text-primary">My Schedule</h3>
                <Button onClick={() => { setEditingEvent(null); setModalOpen(true); }} className="text-sm py-1">Add External Job</Button>
            </div>
            <div className="flex justify-between items-center mb-4">
                <Button onClick={() => changeMonth(-1)} className="text-sm py-1">Prev</Button>
                <h4 className="text-lg font-semibold text-primary">{monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}</h4>
                <Button onClick={() => changeMonth(1)} className="text-sm py-1">Next</Button>
            </div>
            <div className="grid grid-cols-7 gap-px bg-border-light border border-border-light">
                {daysOfWeek.map(day => (
                    <div key={day} className="font-bold text-center text-secondary text-xs p-2 bg-inner-component">{day}</div>
                ))}
                {calendarGrid.map((cell, index) => (
                    <div key={index} className="h-32 bg-component p-1 overflow-y-auto space-y-1">
                        {cell.day && <span className="text-xs font-bold text-secondary">{cell.day}</span>}
                        {cell.events.map((event: any) => (
                            <div 
                                key={event.id} 
                                className={`text-xs text-white p-1 rounded-sm truncate cursor-pointer`}
                                style={{ backgroundColor: event.isInternal ? '#3b82f6' : '#10b981' }}
                                title={event.title}
                                onClick={() => !event.isInternal && setEditingEvent(event)}
                            >
                                {event.title}
                            </div>
                        ))}
                    </div>
                ))}
            </div>
            <ExternalEventModal 
                isOpen={isModalOpen} 
                onClose={() => setModalOpen(false)} 
                onSave={handleSaveEvent} 
                event={editingEvent} 
            />
        </div>
    );
};

export default PersonalCalendar;
