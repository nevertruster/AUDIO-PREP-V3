import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { EquipmentItem, Units } from '../../types';
import { isUnits } from '../../types';
import Card from '../common/Card';
import useStore from '../../store/useStore';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface SubCategoryProps {
  mainCat: string;
  subCatName: string;
  items: EquipmentItem[];
  handleUnitChange: (mainCategory: string, subCategory: string, itemId: number, newUnits: string) => void;
  handleCableUnitChange: (mainCategory: string, subCategory: string, itemId: number, unitType: string, newUnits: string) => void;
}

const SubCategory: React.FC<SubCategoryProps> = ({ mainCat, subCatName, items, handleUnitChange, handleCableUnitChange }) => {
    const isCableCategory = (mainCat: string) => !["MICROFONIA", "RIGGING", "PIES Y CLAMP", "RF"].includes(mainCat);

    return (
        <div className="mb-8">
            <h3 className="text-lg font-semibold text-primary border-b border-gray-200 pb-2 mb-4">{subCatName}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                {items.map(item => {
                    if (isCableCategory(mainCat) && isUnits(item.units)) {
                        const total = Object.values(item.units).reduce((sum, val) => sum + val, 0);
                        return (
                            <div key={item.id} className="bg-inner-component p-3 rounded-lg">
                                <label className="block text-md text-primary mb-2">{item.name}</label>
                                <div className="grid grid-cols-3 gap-2">
                                    {['PA', 'FOH', 'MON', 'ESC', 'REC', 'RF'].map(unitType => (
                                        <div key={unitType}>
                                            <label htmlFor={`item-${item.id}-${unitType}`} className="block text-xs text-secondary capitalize">{unitType}</label>
                                            <input id={`item-${item.id}-${unitType}`} type="number" min="0" value={item.units[unitType.toLowerCase()] || ''} onChange={(e) => handleCableUnitChange(mainCat, subCatName, item.id, unitType, e.target.value)} className="w-full input-field text-sm p-1" />
                                        </div>
                                    ))}
                                </div>
                                <div className="text-right text-sm text-secondary mt-2">Total: <span className="font-bold text-primary">{total}</span></div>
                            </div>
                        );
                    }
                    return (
                        <div key={item.id} className="bg-inner-component p-3 rounded-md flex items-center justify-between">
                            <label htmlFor={`item-${item.id}`} className="text-sm text-primary">{item.name}</label>
                            <input id={`item-${item.id}`} type="number" min="0" value={item.units as number || ''} onChange={(e) => handleUnitChange(mainCat, subCatName, item.id, e.target.value)} className="w-24 input-field" />
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

const EquipmentView: React.FC = () => {
    const { equipment, setEquipment } = useStore();

    if (Object.keys(equipment).length === 0) {
        return <Card><h2 className="text-2xl font-bold mb-4 neon-accent">Equipment Inventory</h2><p>Loading data...</p></Card>;
    }
    const orderedTabs = [
        'CABLES',
        'MICROFONIA',
        'PIES Y CLAMP',
        'RF',
        'COMPUTERS/LICENSES',
        'RIGGING',
        'MISCELANEA',
        'CONSUMIBLES'
    ];
    const mainTabs = orderedTabs.filter(tab => equipment[tab]);
    const [activeMainTab, setActiveMainTab] = useState(mainTabs[0]);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeSubCat, setActiveSubCat] = useState('All');

    useEffect(() => {
        setSearchTerm('');
        setActiveSubCat('All');
    }, [activeMainTab]);

    const handleUnitChange = (mainCategory: string, subCategory: string, itemId: number, newUnits: string) => {
        setEquipment(prevEquipment => ({
            ...prevEquipment,
            [mainCategory]: {
                ...prevEquipment[mainCategory],
                [subCategory]: prevEquipment[mainCategory][subCategory].map(item =>
                    item.id === itemId
                        ? { ...item, units: parseInt(newUnits, 10) || 0 }
                        : item
                ),
            },
        }));
    };

    const handleCableUnitChange = (mainCategory: string, subCategory: string, itemId: number, unitType: string, newUnits: string) => {
        setEquipment(prevEquipment => ({
            ...prevEquipment,
            [mainCategory]: {
                ...prevEquipment[mainCategory],
                [subCategory]: prevEquipment[mainCategory][subCategory].map(item => {
                    if (item.id === itemId && isUnits(item.units)) {
                        return {
                            ...item,
                            units: {
                                ...item.units,
                                [unitType.toLowerCase()]: parseInt(newUnits, 10) || 0,
                            },
                        };
                    }
                    return item;
                }),
            },
        }));
    };
    
    const subCategoriesForCurrentTab = Object.keys(equipment[activeMainTab]);

    const subCategoryOrder: { [key: string]: string[] } = {
        'CABLES': [
            'CABLE XLR',
            'MANGUERAS XLR/LITTON/JACK',
            'CORRIENTE',
            'CARATULAS',
            'SPEAKON',
            'MADI/ETHERNET/OPTOCORE',
            'ADAPTADORES',
            'SOCAPEX',
            'CABLE VEAM Y MIXTOS'
        ],
        'MICROFONIA': [
            'SHURE',
            'SENNHEISER',
            'AKG',
            'DPA',
            'NEUMANN',
            'AUDIOTECHNICA',
            'SE ELECTRONICS',
            'BEYERDYNAMIC',
            'ELECTROVOICE',
            'TELEFUNKEN',
            'EARTHWORKS',
            'CROWN',
            'MIC. DE CONTACTO',
            'CAJAS DE INYECCIÓN',
            'VARIOS'
        ],
        'PIES Y CLAMP': ['PIES', 'PIES RECTOS Y BASES', 'CLAMP'],
        'RF': ['COAXIAL'],
        'COMPUTERS/LICENSES': ['COMPUTERS', 'LICENSES', 'ACCESORIOS'],
        'RIGGING': ['MOTORES', 'CONTROL DE MOTORES', 'BEAMCLAMP', 'ACCESORIOS'],
        'MISCELANEA': ['VARIOS'],
        'CONSUMIBLES': ['CINTAS', 'GUIRIS']
    };

    const orderedSubCats = subCategoryOrder[activeMainTab] || Object.keys(equipment[activeMainTab]);

    const filteredSubCategories = orderedSubCats
        .filter(subCategoryName => equipment[activeMainTab][subCategoryName])
        .filter(subCategoryName => activeSubCat === 'All' || subCategoryName === activeSubCat)
        .map(subCategoryName => {
            const items = equipment[activeMainTab][subCategoryName];
            const filteredItems = items.filter(item =>
                item.name.toLowerCase().includes(searchTerm.toLowerCase())
            );
            return [subCategoryName, filteredItems] as const;
        })
        .filter(([_, items]) => items.length > 0);


    return (
        <Card>
            <h2 className="text-2xl font-bold mb-4 neon-accent">Equipment Inventory</h2>
            <div className="flex border-b border-component mb-4 overflow-x-auto">
                {mainTabs.map(tab => (
                    <button
                        key={tab}
                        onClick={() => setActiveMainTab(tab)}
                        className={`py-2 px-4 text-sm font-medium transition-colors duration-200 whitespace-nowrap ${activeMainTab === tab ? 'border-b-2 border-accent text-accent' : 'text-secondary hover:text-primary'}`}>
                        {tab}
                    </button>
                ))}
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 p-4 bg-inner-component rounded-lg">
                <div className="md:col-span-2">
                     <label htmlFor="search-equipment" className="block text-sm font-medium text-secondary mb-1">Search Equipment</label>
                     <input
                        id="search-equipment"
                        type="text"
                        placeholder="e.g., SM58, JDI, etc."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full input-field"
                    />
                </div>
                <div>
                    <label htmlFor="filter-category" className="block text-sm font-medium text-secondary mb-1">Filter by Category</label>
                    <select
                        id="filter-category"
                        value={activeSubCat}
                        onChange={(e) => setActiveSubCat(e.target.value)}
                        className="w-full input-field"
                    >
                        <option value="All">All Categories</option>
                        {subCategoriesForCurrentTab.map(subCat => (
                            <option key={subCat} value={subCat}>{subCat}</option>
                        ))}
                    </select>
                </div>
            </div>

            <div>
                {filteredSubCategories.length > 0 ? (
                    filteredSubCategories.map(([subCategoryName, items]) => (
                        <SubCategory 
                            key={subCategoryName} 
                            mainCat={activeMainTab} 
                            subCatName={subCategoryName} 
                            items={items} 
                            handleUnitChange={handleUnitChange}
                            handleCableUnitChange={handleCableUnitChange}
                        />
                    ))
                 ) : (
                    <div className="text-center py-12">
                        <p className="text-secondary">No equipment found matching your criteria.</p>
                    </div>
                )}
            </div>
        </Card>
    );
};

export default EquipmentView;