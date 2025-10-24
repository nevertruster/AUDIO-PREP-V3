import React, { useState } from 'react';
import useStore from '../../store/useStore';
import type { Contact } from '../../types';
import Card from '../common/Card';
import Button from '../common/Button';
import Modal from '../common/Modal';
import Input from '../common/Input';
import ConfirmationModal from '../common/ConfirmationModal';

const ContactIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3 text-secondary" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
    </svg>
);
const RoleIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3 text-secondary" viewBox="0 0 20 20" fill="currentColor">
        <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a5.006 5.006 0 013.75-4.906z" />
    </svg>
);
const PhoneIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3 text-secondary" viewBox="0 0 20 20" fill="currentColor">
        <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
    </svg>
);
const EmailIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3 text-secondary" viewBox="0 0 20 20" fill="currentColor">
        <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
        <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
    </svg>
);


const ContactModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onSave: (contact: Omit<Contact, 'id'> & { id?: number }) => void;
    contact: Partial<Contact> | null;
    title: string;
}> = ({ isOpen, onClose, onSave, contact, title }) => {
    const [formData, setFormData] = useState<Partial<Contact>>({});

    React.useEffect(() => {
        setFormData(contact || { name: '', role: '', phone: '', email: '' });
    }, [contact]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSave = () => {
        onSave(formData as Omit<Contact, 'id'> & { id?: number });
        onClose();
    };

    if (!isOpen) return null;

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={title}>
            <div className="space-y-4">
                <Input label="Name" name="name" value={formData.name || ''} onChange={handleChange} />
                <Input label="Role" name="role" value={formData.role || ''} onChange={handleChange} />
                <Input label="Phone" name="phone" type="tel" value={formData.phone || ''} onChange={handleChange} />
                <Input label="Email" name="email" type="email" value={formData.email || ''} onChange={handleChange} />
            </div>
            <div className="mt-6 text-right">
                <Button onClick={handleSave}>Save Contact</Button>
            </div>
        </Modal>
    );
};


const ContactsCard: React.FC = () => {
    const { contacts, setContacts } = useStore();
    const [isModalOpen, setModalOpen] = useState(false);
    const [editingContact, setEditingContact] = useState<Partial<Contact> | null>(null);
    const [isConfirmOpen, setConfirmOpen] = useState(false);
    const [contactToDelete, setContactToDelete] = useState<Contact | null>(null);

    const handleSave = (contact: Omit<Contact, 'id'> & { id?: number }) => {
        if (contact.id) {
            // Update existing
            setContacts(prev => prev.map(c => c.id === contact.id ? { ...c, ...contact } as Contact : c));
        } else {
            // Add new
            setContacts(prev => [...prev, { ...contact, id: Date.now() } as Contact]);
        }
    };
    
    const handleDeleteRequest = (contact: Contact) => {
        setContactToDelete(contact);
        setConfirmOpen(true);
    };

    const handleConfirmDelete = () => {
        if (contactToDelete) {
            setContacts(prev => prev.filter(c => c.id !== contactToDelete.id));
        }
        setConfirmOpen(false);
        setContactToDelete(null);
    };
    
    return (
        <Card>
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-primary">Project Contacts</h2>
                <Button onClick={() => { setEditingContact(null); setModalOpen(true); }} className="text-sm py-1">Add Contact</Button>
            </div>
            {contacts.length > 0 ? (
                <ul className="space-y-4">
                    {contacts.map(contact => (
                        <li key={contact.id} className="bg-inner-component p-4 rounded-lg group">
                            <div className="flex justify-between items-start">
                                <div>
                                    <div className="flex items-center"><ContactIcon /> <span className="font-bold text-primary">{contact.name}</span></div>
                                    <div className="flex items-center text-sm text-secondary mt-1"><RoleIcon /> {contact.role}</div>
                                </div>
                                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button onClick={() => { setEditingContact(contact); setModalOpen(true); }} className="text-accent hover:underline text-xs">Edit</button>
                                    <button onClick={() => handleDeleteRequest(contact)} className="text-red-500 hover:underline text-xs">Delete</button>
                                </div>
                            </div>
                            <div className="mt-3 border-t border-component pt-3 space-y-2">
                                <div className="flex items-center text-sm text-secondary"><PhoneIcon /><a href={`tel:${contact.phone}`} className="hover:text-accent">{contact.phone}</a></div>
                                <div className="flex items-center text-sm text-secondary"><EmailIcon /><a href={`mailto:${contact.email}`} className="hover:text-accent">{contact.email}</a></div>
                            </div>
                        </li>
                    ))}
                </ul>
            ) : <p className="text-secondary text-center py-6">No contacts added yet.</p>}
            
            <ContactModal
                isOpen={isModalOpen}
                onClose={() => setModalOpen(false)}
                onSave={handleSave}
                contact={editingContact}
                title={editingContact?.id ? 'Edit Contact' : 'Add New Contact'}
            />
            
            <ConfirmationModal
                isOpen={isConfirmOpen}
                onClose={() => setConfirmOpen(false)}
                onConfirm={handleConfirmDelete}
                title="Confirm Deletion"
            >
                Are you sure you want to permanently delete the contact "<strong>{contactToDelete?.name}</strong>"? This action cannot be undone.
            </ConfirmationModal>
        </Card>
    );
};

export default ContactsCard;