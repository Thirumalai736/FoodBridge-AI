package com.foodbridge.core.service;

import com.foodbridge.core.entity.Ngo;
import com.foodbridge.core.exception.ResourceNotFoundException;
import com.foodbridge.core.repository.NgoRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class NgoService {

    private final NgoRepository ngoRepository;

    public NgoService(NgoRepository ngoRepository) {
        this.ngoRepository = ngoRepository;
    }

    public List<Ngo> getAllNgos() {
        return ngoRepository.findAll();
    }

    public Ngo getNgoById(Long id) {
        return ngoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("NGO not found with id: " + id));
    }

    public Ngo getNgoByUserId(Long userId) {
        return ngoRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("NGO profile not found for user: " + userId));
    }
}
