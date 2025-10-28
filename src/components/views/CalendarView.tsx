import React from 'react';
import useStore from '../../store/useStore';
import Button from '../common/Button';
import NormalCalendarView from './NormalCalendarView';

const CalendarView: React.FC = () => {
    const { setMainView } = useStore();

    return (
        <div className="p-4 md:p-8">
            <header className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold text-primary">Projects Calendar</h1>
                <Button onClick={() => setMainView('projects')}>Back to Projects</Button>
            </header>
            <div>
                <NormalCalendarView />
            </div>
        </div>
    );
};

export default CalendarView;