import React, { useState, useEffect } from 'react';
import useStore from '../../store/useStore';
import type { StaffMember, Technician } from '../../types';
import Button from '../common/Button';
import AddStaffFromDbModal from './AddStaffFromDbModal';

const staffColors = ['#10b981', '#f97316', '#ec4899', '#8b5cf6', '#ef4444', '#f59e0b', '#6b7280'];
const teamLeadColor = '#3b82f6';
const getNextColor = (staffCount: number) => staffColors[staffCount % staffColors.length];

const StaffList: React.FC = () => {
  const { staff, setStaff, eventData } = useStore();
  const [isDbModalOpen, setIsDbModalOpen] = useState(false);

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

  const addStaffFromDb = (technician: Technician) => {
    setStaff(prevStaff => {
        const newStaffer: StaffMember = {
            id: technician.id, // Use the user UID as the staff member ID
            name: `${technician.firstName} ${technician.lastName}`,
            role: 'Technician', // Default role, can be changed later
            email: technician.email,
            color: getNextColor(prevStaff.filter(s => s.role !== 'Team Lead').length),
            photoURL: technician.photoURL,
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
            <Button onClick={() => setIsDbModalOpen(true)} className="text-sm py-1">Add From DB</Button>
        </div>
        <ul className="space-y-3">
            {staff.map(member => (
                <li key={member.id} className="bg-inner-component p-3 rounded-lg flex justify-between items-center group">
                    <div className="flex items-center">
                        {member.photoURL ? (
                            <img src={member.photoURL} alt={member.name} className="w-10 h-10 rounded-full mr-3 object-cover" />
                        ) : (
                            <span className="w-10 h-10 rounded-full mr-3 flex-shrink-0 flex items-center justify-center text-white font-bold text-sm" style={{ backgroundColor: member.color || staffColors[0] }}>
                                {member.name.charAt(0)}
                            </span>
                        )}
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
        <AddStaffFromDbModal 
            isOpen={isDbModalOpen} 
            onClose={() => setIsDbModalOpen(false)} 
            onAddStaff={addStaffFromDb} 
        />
    </div>
  );
};

export default StaffList;
