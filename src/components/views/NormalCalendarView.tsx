import React, { useState, useMemo } from 'react';
import useStore from '../../store/useStore';
import type { Project } from '../../types';

const NormalCalendarView: React.FC = () => {
    const { projects, selectProject } = useStore();
    const [currentDate, setCurrentDate] = useState(new Date());

    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();

    const changeMonth = (offset: number) => {
        setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + offset, 1));
    };

    const calendarGrid = useMemo(() => {
        const grid = [];
        const startingDay = firstDayOfMonth.getDay();
        const totalSlots = startingDay + daysInMonth;
        const monthStart = firstDayOfMonth.getTime();
        const monthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getTime();

        const relevantProjects = projects.filter(p => {
            if (p.isArchived) return false;
            const showStart = new Date(p.data.eventData.showDate).getTime();
            const showEnd = new Date(p.data.eventData.eventEndDate || p.data.eventData.showDate).getTime();
            return (showStart <= monthEnd && showEnd >= monthStart);
        });

        for (let i = 0; i < totalSlots; i++) {
            if (i < startingDay) {
                grid.push({ day: null, events: [] });
            } else {
                const day = i - startingDay + 1;
                const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
                const dayStart = date.setHours(0, 0, 0, 0);
                const dayEnd = date.setHours(23, 59, 59, 999);

                const eventsForDay = relevantProjects.filter(p => {
                    const showStart = new Date(p.data.eventData.showDate).setHours(0,0,0,0);
                    const showEnd = new Date(p.data.eventData.eventEndDate || p.data.eventData.showDate).setHours(23,59,59,999);
                    return dayStart <= showEnd && dayEnd >= showStart;
                });

                grid.push({ day, events: eventsForDay });
            }
        }
        return grid;
    }, [currentDate, projects]);

    return (
        <div className="bg-component p-4 rounded-lg shadow-lg">
            <div className="flex justify-between items-center mb-4">
                <button onClick={() => changeMonth(-1)} className="button-primary text-sm py-1">Prev</button>
                <h3 className="text-xl font-bold text-primary">{monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}</h3>
                <button onClick={() => changeMonth(1)} className="button-primary text-sm py-1">Next</button>
            </div>
            <div className="grid grid-cols-7 gap-px bg-border-light border border-border-light">
                {daysOfWeek.map(day => (
                    <div key={day} className="font-bold text-center text-secondary text-sm p-2 bg-inner-component">{day}</div>
                ))}
                {calendarGrid.map((cell, index) => (
                    <div key={index} className="h-32 bg-component p-1 overflow-hidden relative">
                        {cell.day && <span className="text-xs font-bold text-secondary">{cell.day}</span>}
                        <div className="space-y-1 mt-1">
                            {cell.events.map(event => (
                                <div 
                                    key={event.id} 
                                    onClick={() => selectProject(event.id)}
                                    className="text-xs text-white p-1 rounded-sm truncate cursor-pointer hover:opacity-80"
                                    style={{ backgroundColor: '#3b82f6' }} // Example color
                                    title={event.name}
                                >
                                    {event.name}
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default NormalCalendarView;
