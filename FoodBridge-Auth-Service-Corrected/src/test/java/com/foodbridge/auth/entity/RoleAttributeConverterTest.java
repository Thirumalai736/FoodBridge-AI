package com.foodbridge.auth.entity;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import org.junit.jupiter.api.Test;

class RoleAttributeConverterTest {

    private final RoleAttributeConverter converter = new RoleAttributeConverter();

    @Test
    void convertsLowerCaseDatabaseValuesToEnum() {
        assertEquals(Role.DONOR, converter.convertToEntityAttribute("donor"));
        assertEquals(Role.NGO, converter.convertToEntityAttribute("ngo"));
        assertEquals(Role.VOLUNTEER, converter.convertToEntityAttribute("volunteer"));
        assertEquals(Role.ADMIN, converter.convertToEntityAttribute("admin"));
    }

    @Test
    void convertsEnumToCanonicalDatabaseValue() {
        assertEquals("DONOR", converter.convertToDatabaseColumn(Role.DONOR));
        assertEquals("NGO", converter.convertToDatabaseColumn(Role.NGO));
        assertEquals("VOLUNTEER", converter.convertToDatabaseColumn(Role.VOLUNTEER));
        assertEquals("ADMIN", converter.convertToDatabaseColumn(Role.ADMIN));
    }

    @Test
    void handlesNullsSafely() {
        assertNull(converter.convertToEntityAttribute(null));
        assertNull(converter.convertToDatabaseColumn(null));
    }
}
