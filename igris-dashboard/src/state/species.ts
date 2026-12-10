import { createContext, useContext } from 'react';

/** Planta que muestra la escena 3D: tomate (cámara del laboratorio) o vid (agricultor con parcela de vid). */
export type PlantSpecies = 'tomato' | 'vine';
export const PlantSpeciesContext = createContext<PlantSpecies>('tomato');
export const usePlantSpecies = () => useContext(PlantSpeciesContext);
