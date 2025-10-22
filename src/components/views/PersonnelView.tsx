import React from 'react';
import Card from '../common/Card';
import StaffList from '../personnel/StaffList';
import TimeLogCalendar from '../personnel/TimeLogCalendar';
import Chat from '../personnel/Chat';

const PersonnelView: React.FC = () => {
  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold text-primary neon-text">Personnel Management</h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Staff List Column */}
        <div className="lg:col-span-1 space-y-8">
          <Card>
            <StaffList />
          </Card>
        </div>

        {/* Calendar and Chat Column */}
        <div className="lg:col-span-2 space-y-8">
          <Card>
            <TimeLogCalendar />
          </Card>
          <Card>
            <Chat />
          </Card>
        </div>

      </div>
    </div>
  );
};

export default PersonnelView;
