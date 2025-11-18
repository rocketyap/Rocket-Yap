import Layout from "./Layout.jsx";

import Home from "./Home";

import Discover from "./Discover";

import ServerChat from "./ServerChat";

import DirectMessages from "./DirectMessages";

import FriendRequests from "./FriendRequests";

import TermsOfService from "./TermsOfService";

import PrivacyPolicy from "./PrivacyPolicy";

import DiscoverBots from "./DiscoverBots";

import WhatsHappening from "./WhatsHappening";

import Credits from "./Credits";

import Friends from "./Friends";

import Themes from "./Themes";

import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';

const PAGES = {
    
    Home: Home,
    
    Discover: Discover,
    
    ServerChat: ServerChat,
    
    DirectMessages: DirectMessages,
    
    FriendRequests: FriendRequests,
    
    TermsOfService: TermsOfService,
    
    PrivacyPolicy: PrivacyPolicy,
    
    DiscoverBots: DiscoverBots,
    
    WhatsHappening: WhatsHappening,
    
    Credits: Credits,
    
    Friends: Friends,
    
    Themes: Themes,
    
}

function _getCurrentPage(url) {
    if (url.endsWith('/')) {
        url = url.slice(0, -1);
    }
    let urlLastPart = url.split('/').pop();
    if (urlLastPart.includes('?')) {
        urlLastPart = urlLastPart.split('?')[0];
    }

    const pageName = Object.keys(PAGES).find(page => page.toLowerCase() === urlLastPart.toLowerCase());
    return pageName || Object.keys(PAGES)[0];
}

// Create a wrapper component that uses useLocation inside the Router context
function PagesContent() {
    const location = useLocation();
    const currentPage = _getCurrentPage(location.pathname);
    
    return (
        <Layout currentPageName={currentPage}>
            <Routes>            
                
                    <Route path="/" element={<Home />} />
                
                
                <Route path="/Home" element={<Home />} />
                
                <Route path="/Discover" element={<Discover />} />
                
                <Route path="/ServerChat" element={<ServerChat />} />
                
                <Route path="/DirectMessages" element={<DirectMessages />} />
                
                <Route path="/FriendRequests" element={<FriendRequests />} />
                
                <Route path="/TermsOfService" element={<TermsOfService />} />
                
                <Route path="/PrivacyPolicy" element={<PrivacyPolicy />} />
                
                <Route path="/DiscoverBots" element={<DiscoverBots />} />
                
                <Route path="/WhatsHappening" element={<WhatsHappening />} />
                
                <Route path="/Credits" element={<Credits />} />
                
                <Route path="/Friends" element={<Friends />} />
                
                <Route path="/Themes" element={<Themes />} />
                
            </Routes>
        </Layout>
    );
}

export default function Pages() {
    return (
        <Router>
            <PagesContent />
        </Router>
    );
}