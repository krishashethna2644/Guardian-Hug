import React from 'react';

function Footer() {
    return (
        <footer className="bg-gray-800 text-white py-8">
            <div className="container mx-auto px-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div>
                        <div className="flex items-center mb-4">
                            <img 
                                src="/logo.png" 
                                alt="GuardianHug Logo" 
                                className="h-8 w-auto mr-2 brightness-200"
                            />
                            <h3 className="text-lg font-semibold">About GuardianHug</h3>
                        </div>
                        <p className="text-gray-400">
                            Secure digital inheritance platform helping you protect and manage your assets for future generations.
                        </p>
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold mb-4">Quick Links</h3>
                        <ul className="space-y-2">
                            <li><a href="#" className="text-gray-400 hover:text-white">Home</a></li>
                            <li><a href="#" className="text-gray-400 hover:text-white">Features</a></li>
                            <li><a href="#" className="text-gray-400 hover:text-white">Contact</a></li>
                            <li><a href="#" className="text-gray-400 hover:text-white">Privacy Policy</a></li>
                        </ul>
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold mb-4">Contact Us</h3>
                        <ul className="space-y-2 text-gray-400">
                            <li>krisharitika@gmail.com</li>
                            <li>7490026040/ 9898455925</li>
                            <li>JP Dawer, Department of ICT,</li>
                            <li>Veer Narmad South Gujarat University,</li>
                            <li>Surat</li>
                        </ul>
                    </div>
                </div>

            </div>
        </footer>
    );
}

export default Footer;