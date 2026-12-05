import { useState } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import heroImg from './assets/hero.png'
import './App.css'

import { useEffect } from "react";
import { getProfile } from "./api/auth.api";

function App() {

  useEffect(() => {

    getProfile()
      .then(res => {
        console.log(res.data);
      })
      .catch(err => {
        console.log(err.response?.data);
      });

  }, []);

  return (
    <h1>Chat App</h1>
  );
}

export default App;
