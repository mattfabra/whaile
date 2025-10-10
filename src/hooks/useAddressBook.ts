import { useState, useEffect } from "react";
import { v4 as uuidv4 } from "uuid";

interface SavedAddress {
  id: string;
  label: string;
  address: string;
  createdAt: number;
}

const STORAGE_KEY = "whaile_address_book";

export function useAddressBook() {
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setAddresses(JSON.parse(stored));
      } catch (error) {
        console.error("Error loading address book:", error);
      }
    }
  }, []);

  const saveToStorage = (data: SavedAddress[]) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    setAddresses(data);
  };

  const addAddress = (label: string, address: string) => {
    const newAddress: SavedAddress = {
      id: uuidv4(),
      label,
      address,
      createdAt: Date.now(),
    };
    saveToStorage([...addresses, newAddress]);
  };

  const removeAddress = (id: string) => {
    saveToStorage(addresses.filter((a) => a.id !== id));
  };

  const updateAddress = (id: string, label: string, address: string) => {
    saveToStorage(
      addresses.map((a) =>
        a.id === id ? { ...a, label, address } : a
      )
    );
  };

  return {
    addresses,
    addAddress,
    removeAddress,
    updateAddress,
  };
}
