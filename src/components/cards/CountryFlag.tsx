"use client";

import Image from "next/image";
import {useState} from "react";
import styles from "./wall.module.css";

const names=new Intl.DisplayNames(["en"],{type:"region"});

export default function CountryFlag({code}:{code:string}) {
  const [failed,setFailed]=useState(false);
  if(!/^[A-Z]{2}$/.test(code))return null;
  const name=names.of(code)??code;
  return <span className={styles.countryFlag}>
    {failed?<span aria-hidden="true">{code}</span>:<Image
      src={"https://flagcdn.com/w40/"+code.toLowerCase()+".png"}
      alt="" width={24} height={16} unoptimized onError={()=>setFailed(true)}/>}
    <span>{name}</span>
  </span>;
}
