import React, { useState, useEffect } from 'react';
import useStore from '../../store/useStore';
import type { StaffMember } from '../../types';
import Button from '../common/Button';
import AddStaffModal from './AddStaffModal';

const staffColors = ['#10b981', '#f97316', '#ec4899', '#8b5cf6', '#ef4444', '#f59e0b', '#6b7280'];
const teamLeadColor = '#3b82f6';
const getNextColor = (staffCount: number) => staffColors[staffCount % staffColors.length];

const StaffList: React.FC = () => {
  const { staff, setStaff, eventData } = useStore();
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Automatically add/update the team lead in the staff list
  useEffect(() => {
    if (eventData.teamLead) {
        setStaff(prevStaff => {
            const teamLeadInStaff = prevStaff.find(s => s.role === 'Team Lead');
            if (!teamLeadInStaff || teamLeadInStaff.name !== eventData.teamLead) {
                const otherStaff = prevStaff.filter(s => s.role !== 'Team Lead');
                const newTeamLead: StaffMember = {
                    id: 'team-lead',
                    name: eventData.teamLead,
                    role: 'Team Lead',
                    color: teamLeadColor,
                };
                return [newTeamLead, ...otherStaff];
            }
            return prevStaff;
        });
    }
  }, [eventData.teamLead, setStaff]);

  const addStaffMember = (name: string, role: string) => {
    setStaff(prevStaff => {
        const newStaffer: StaffMember = {
            id: Date.now().toString(),
            name,
            role,
            color: getNextColor(prevStaff.filter(s => s.role !== 'Team Lead').length),
        };
        return [...prevStaff, newStaffer];
    });
  };

  const removeStaffMember = (staffId: string) => {
    setStaff(prev => prev.filter(s => s.id !== staffId));
  };

  return (
    <div>
        <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold">Staff</h3>
            <Button onClick={() => setIsModalOpen(true)} className="text-sm py-1">Add</Button>
        </div>
        <ul className="space-y-3">
            {staff.map(member => (
                <li key={member.id} className="bg-inner-component p-3 rounded-lg flex justify-between items-center group">
                    <div className="flex items-center">
                        <span className="w-3 h-3 rounded-full mr-3 flex-shrink-0" style={{ backgroundColor: member.color || staffColors[0] }}></span>
                        <div>
                            <p className="font-bold text-primary">{member.name}</p>
                            <p className="text-sm text-secondary">{member.role}</p>
                        </div>
                    </div>
                    {member.role !== 'Team Lead' && (
                        <button 
                            onClick={() => removeStaffMember(member.id)}
                            className="text-red-500 hover:text-red-700 opacity-0 group-hover:opacity-100 transition-opacity text-xs font-semibold"
                        >
                            Remove
                        </button>
                    )}
                </li>
            ))}
        </ul>
        <AddStaffModal 
            isOpen={isModalOpen} 
            onClose={() => setIsModalOpen(false)} 
            onAddStaff={addStaffMember} 
        />
    </div>
  );
};

export default StaffList;
