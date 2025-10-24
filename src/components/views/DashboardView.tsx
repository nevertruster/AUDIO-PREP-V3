
import React, { useState, useCallback, memo } from 'react';
import useStore from '../../store/useStore';
import { isUnits } from '../../types';
import Card from '../common/Card';
import Input from '../common/Input';
import ContactsCard from '../dashboard/ContactsCard';
import LocationCard from '../dashboard/LocationCard';
import AccessCodeCard from '../dashboard/AccessCodeCard';

const EventDetailsCard: React.FC = () => {
    const { eventData, setEventData, technicians, isCurrentUserAdmin } = useStore();

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setEventData(prev => ({...prev, [e.target.name]: e.target.value}));
    };

    return (
        <Card>
            <h2 className="text-xl font-bold mb-4 text-primary">Event Details</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input label="Event Name" name="name" value={eventData.name} onChange={handleChange} disabled={!isCurrentUserAdmin} />
                <Input label="Location" name="location" value={eventData.location} onChange={handleChange} disabled={!isCurrentUserAdmin} />
                <div>
                    <label htmlFor="teamLead" className="block text-sm font-medium text-secondary mb-1">Team Lead</label>
                    <select id="teamLead" name="teamLead" value={eventData.teamLead} onChange={handleChange} className="w-full input-field" disabled={!isCurrentUserAdmin}>
                        <option value="">Select a Team Lead</option>
                        {technicians.map(tech => (
                            <option key={tech.id} value={`${tech.firstName} ${tech.lastName}`}>
                                {tech.firstName} {tech.lastName}
                            </option>
                        ))}
                    </select>
                </div>
                <Input label="Prod Manager" name="prodManager" value={eventData.prodManager} onChange={handleChange} disabled={!isCurrentUserAdmin} />
                <Input label="Billing Company" name="billingCompany" value={eventData.billingCompany} onChange={handleChange} disabled={!isCurrentUserAdmin} />
                <Input label="Prep Date" name="prepDate" type="date" value={eventData.prepDate} onChange={handleChange} disabled={!isCurrentUserAdmin} />
                <Input label="Load-in Date" name="loadInDate" type="date" value={eventData.loadInDate} onChange={handleChange} disabled={!isCurrentUserAdmin} />
                <Input label="Show Date" name="showDate" type="date" value={eventData.showDate} onChange={handleChange} disabled={!isCurrentUserAdmin} />
                <Input label="Event Start Date" name="eventStartDate" type="date" value={eventData.eventStartDate || ''} onChange={handleChange} disabled={!isCurrentUserAdmin} />
                <Input label="Event End Date" name="eventEndDate" type="date" value={eventData.eventEndDate || ''} onChange={handleChange} disabled={!isCurrentUserAdmin} />
            </div>
        </Card>
    );
};

const EquipmentSummary: React.FC = () => {
    const { equipment } = useStore();
    const totalItems = Object.values(equipment).reduce((total, mainCat) => 
        total + Object.values(mainCat).reduce((subTotal, items) => subTotal + items.length, 0), 0);

    const usedItems = Object.values(equipment)
        .flatMap(mainCat => Object.values(mainCat))
        .flat()
        .filter(item => {
            if (isUnits(item.units)) {
                return Object.values(item.units).some(u => u > 0);
            } else if (typeof item.units === 'number') {
                return item.units > 0;
            }
            return false;
        }).length;

    return (
        <Card>
            <h2 className="text-xl font-bold mb-4 text-primary">Equipment Summary</h2>
            <div className="flex justify-around text-center">
                <div>
                    <p className="text-3xl font-bold text-accent">{Object.keys(equipment).length}</p>
                    <p className="text-secondary">Main Categories</p>
                </div>
                <div>
                    <p className="text-3xl font-bold text-accent">{totalItems}</p>
                    <p className="text-secondary">Total Item Types</p>
                </div>
                <div>
                    <p className="text-3xl font-bold text-accent">{usedItems}</p>
                    <p className="text-secondary">Used Item Types</p>
                </div>
            </div>
        </Card>
    );
};

const AttachmentsList: React.FC = () => {
    const { attachments } = useStore();
    return (
        <Card>
            <h2 className="text-xl font-bold mb-4 text-primary">Attachments</h2>
            {attachments.length > 0 ? (
                <ul className="space-y-2">
                    {attachments.map(att => (
                        <li key={att.id} className="flex justify-between items-center bg-inner-component p-3 rounded-md">
                            <a href={att.url} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline font-medium">{att.name}</a>
                        </li>
                    ))}
                </ul>
            ) : <p className="text-secondary">No attachments added yet.</p>}
        </Card>
    );
};



const DashboardView: React.FC = () => {
    const { racks, eventData } = useStore();

    return (
        <div className="space-y-8">
            <h1 className="text-3xl font-bold text-primary neon-text">Project Dashboard</h1>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-8">
                    <EventDetailsCard />
                    <EquipmentSummary />
                    <AttachmentsList />
                </div>
                <div className="space-y-8">
                    <ContactsCard />
                    <LocationCard location={eventData.location} />
                    <AccessCodeCard />
                    {racks.length > 0 && (
                        <Card>
                            <h2 className="text-xl font-bold mb-4 text-primary">Rack Summary</h2>
                             <div className="space-y-2">
                                {racks.map(rack => (
                                    <div key={rack.id} className="bg-inner-component p-3 rounded-lg flex justify-between items-center">
                                        <div>
                                            <h3 className="font-bold text-primary">{rack.name}</h3>
                                            <span className="text-xs text-secondary">{rack.height}U, {rack.type} width</span>
                                        </div>
                                        <span className="text-sm font-bold text-accent">{rack.equipmentFront.length + rack.equipmentBack.length} items</span>
                                    </div>
                                ))}
                            </div>
                        </Card>
                    )}
                </div>
            </div>
        </div>
    );
};

export default DashboardView;
