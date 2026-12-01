// 조립된 유스케이스와 도구들을 화면 컴포넌트에 넘겨주는 통로.
import { createContext, useContext } from "react";

export const ServicesContext = createContext(null);
export const useServices = () => useContext(ServicesContext);
