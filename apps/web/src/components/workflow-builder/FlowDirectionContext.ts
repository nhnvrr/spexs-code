import { createContext, useContext } from 'react'

export type FlowDirection = 'horizontal' | 'vertical'

export const FlowDirectionContext = createContext<FlowDirection>('horizontal')

export const useFlowDirection = () => useContext(FlowDirectionContext)
