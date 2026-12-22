import type { AudioApi, ViewModelApi } from '../core/types';
import { ViewModel } from './viewmodel';

export function createViewModel(audio: AudioApi): ViewModelApi { return new ViewModel(audio); }
