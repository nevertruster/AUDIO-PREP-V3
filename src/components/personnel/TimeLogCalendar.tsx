import React, { useState } from 'react';
import useStore from '../../store/useStore';
import type { TimeLog } from '../../types';
import Button from '../common/Button';
import TimeLogModal from './TimeLogModal';

const staffColors = ['#3b82f6', '#10b981', '#f97316', '#ec4899', '#8b5cf6', '#ef4444', '#f59e0b', '#6b7280'];

const TimeLogCalendar: React.FC = () => {
    const { timeLogs, setTimeLogs, staff, eventData } = useStore();
    const [currentDate, setCurrentDate] = useState(new Date());
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedDate, setSelectedDate] = useState('');

    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();
    const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();

    const changeMonth = (offset: number) => {
        setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + offset, 1));
    };

    const handleDayClick = (day: number) => {
        const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        setSelectedDate(dateStr);
        setIsModalOpen(true);
    };

    const handleSaveLogs = (logsForDay: { staffId: string; hours: number }[]) => {
        setTimeLogs(prevTimeLogs => {
            const otherLogs = prevTimeLogs.filter(log => log.date !== selectedDate);
            const newLogs: TimeLog[] = logsForDay
                .filter(l => l.hours > 0)
                .map(l => ({
                    id: `${selectedDate}-${l.staffId}`,
                    date: selectedDate,
                    staffId: l.staffId,
                    hours: l.hours,
                }));
            return [...otherLogs, ...newLogs];
        });
    };

    const renderCalendarGrid = () => {
        const blanks = Array(firstDayOfMonth).fill(null);
        const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
        const totalSlots = [...blanks, ...days];
        
        const specialDateColors = {
            prep: 'rgba(245, 158, 11, 0.2)', // amber-400
            loadIn: 'rgba(59, 130, 246, 0.2)', // blue-500
            show: 'rgba(236, 72, 153, 0.2)', // pink-500
            event: 'rgba(22, 163, 74, 0.2)', // green-600
        };

        return totalSlots.map((day, index) => {
            if (!day) {
                return <div key={`blank-${index}`} className="border border-component"></div>;
            }
            const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            
            const logsForDay = timeLogs.filter(log => log.date === dateStr);
            const staffWithHours = staff.filter(s => logsForDay.some(l => l.staffId === s.id));

            let dayBgColor = 'transparent';
            const currentDateObj = new Date(dateStr);
            const eventStartDate = eventData.eventStartDate ? new Date(eventData.eventStartDate) : null;
            const eventEndDate = eventData.eventEndDate ? new Date(eventData.eventEndDate) : null;

            if (eventStartDate && eventEndDate && currentDateObj >= eventStartDate && currentDateObj <= eventEndDate) {
                dayBgColor = specialDateColors.event;
            }

            if (dateStr === eventData.prepDate) dayBgColor = specialDateColors.prep;
            else if (dateStr === eventData.loadInDate) dayBgColor = specialDateColors.loadIn;
            else if (dateStr === eventData.showDate) dayBgColor = specialDateColors.show;

            return (
                <div 
                    key={day} 
                    onClick={() => handleDayClick(day)} 
                    className="border border-component p-2 text-center cursor-pointer hover:bg-inner-component transition-colors duration-200 relative min-h-[80px]"
                    style={{ backgroundColor: dayBgColor }}
                >
                    <p className="font-bold">{day}</p>
                    <div className="flex flex-wrap justify-center gap-1 mt-2 absolute bottom-2 left-0 right-0 px-1">
                        {staffWithHours.map(s => (
                            <span 
                                key={s.id} 
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: s.color || staffColors[0] }}
                                title={s.name}
                            ></span>
                        ))}
                    </div>
                </div>
            );
        });
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <Button onClick={() => changeMonth(-1)} className="text-sm py-1">Prev</Button>
                <h3 className="text-lg font-bold">{monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}</h3>
                <Button onClick={() => changeMonth(1)} className="text-sm py-1">Next</Button>
            </div>
            <div className="grid grid-cols-7 gap-1">
                {daysOfWeek.map(day => (
                    <div key={day} className="font-bold text-center text-secondary text-sm p-2">{day}</div>
                ))}
                {renderCalendarGrid()}
            </div>
            <TimeLogModal 
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSave={handleSaveLogs}
                selectedDate={selectedDate}
                staff={staff}
                existingLogs={timeLogs}
            />
        </div>
    );
};

export default TimeLogCalendar;
