/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

import { KeychainPersistence } from "../../src";
import { FileSystemUtils } from "../util/FileSystemUtils";

const mockSetPassword = jest.fn().mockResolvedValue(undefined);
const mockGetPassword = jest.fn().mockResolvedValue(null);
const mockDeletePassword = jest.fn().mockResolvedValue(true);

jest.mock("@napi-rs/keyring", () => ({
    AsyncEntry: jest.fn().mockImplementation(() => ({
        setPassword: mockSetPassword,
        getPassword: mockGetPassword,
        deletePassword: mockDeletePassword,
    })),
}));

describe("Test KeyChainPersistence", () => {
    const filePath = "./keychain-test.json";
    const serviceName = "testService";
    const accountName = "accountName";

    afterEach(async () => {
        await FileSystemUtils.cleanUpFile(filePath);
    });

    test("exports a class", async () => {
        const persistence = await KeychainPersistence.create(
            filePath,
            serviceName,
            accountName
        );
        expect(persistence).toBeInstanceOf(KeychainPersistence);
    });

    test("creates a cache persistence if doesnt exist", async () => {
        await KeychainPersistence.create(filePath, serviceName, accountName);
        expect(await FileSystemUtils.doesFileExist(filePath)).toBe(true);
    });

    test("Returns correct persistence path", async () => {
        const persistence = await KeychainPersistence.create(
            filePath,
            serviceName,
            accountName
        );
        expect(persistence.getFilePath()).toEqual(filePath);
    });

    test("Saves and loads contents", async () => {
        const persistence = await KeychainPersistence.create(
            filePath,
            serviceName,
            accountName
        );
        const contents = "test";
        await persistence.load();
        await persistence.save(contents);

        expect(mockSetPassword).toHaveBeenCalledTimes(1);
        expect(mockSetPassword).toHaveBeenCalledWith(contents);
        expect(mockGetPassword).toHaveBeenCalledTimes(1);
    });

    test("deletes persistence", async () => {
        const persistence = await KeychainPersistence.create(
            filePath,
            serviceName,
            accountName
        );
        await persistence.delete();

        expect(mockDeletePassword).toHaveBeenCalledTimes(1);
        expect(await FileSystemUtils.doesFileExist(filePath)).toBe(false);
    });

    test("Persistence modified, reload necessary", async () => {
        const persistence = await KeychainPersistence.create(
            filePath,
            serviceName,
            accountName
        );
        expect(await persistence.reloadNecessary(0)).toBe(true);
    });

    test("Persistence not modified, reload not necessary", async () => {
        const persistence = await KeychainPersistence.create(
            filePath,
            serviceName,
            accountName
        );
        setTimeout(async () => {
            expect(await persistence.reloadNecessary(Date.now())).toBe(false);
        }, 100);
    });
});
