import { state } from './state.js';

const deficiencyCount = document.getElementById('deficiencyCount');
const safetyCount = document.getElementById('safetyCount');
const generalCount = document.getElementById('generalCount');
const resolvedCount = document.getElementById('resolvedCount');

export function updateStats() {
    deficiencyCount.textContent = state.pins.filter(p => p.metadata.category === 'deficiency' && p.metadata.status === 'open').length;
    safetyCount.textContent = state.pins.filter(p => p.metadata.category === 'safety' && p.metadata.status === 'open').length;
    generalCount.textContent = state.pins.filter(p => p.metadata.category === 'general' && p.metadata.status === 'open').length;
    resolvedCount.textContent = state.pins.filter(p => p.metadata.status === 'resolved').length;
}