
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';
import { supabaseUrl, supabaseKey } from './config.js';

// --- SUPABASE CLIENT SETUP ---
const supabase = createClient(supabaseUrl, supabaseKey);

// --- AUTHENTICATION ---

async function getSession() {
    const { data, error } = await supabase.auth.getSession();
    if (error) {
        console.error('Error getting session:', error);
        return null;
    }
    return data.session;
}

async function signUp(email, password) {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) {
        console.error('Error signing up:', error);
        return { user: null, error };
    }
    return { user: data.user, error: null };
}

async function signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
        console.error('Error signing in:', error);
        return { session: null, error };
    }
    return { session: data.session, error: null };
}

async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) {
        console.error('Error signing out:', error);
    }
}


// --- DATABASE OPERATIONS ---

async function getTopics() {
    const { data: topics, error } = await supabase
        .from('topics')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching topics:', error);
        return [];
    }
    return topics;
}

async function getTopic(id) {
    const { data, error } = await supabase
        .from('topics')
        .select('*')
        .eq('id', id)
        .single();

    if (error) {
        console.error('Error fetching topic:', error);
        return null;
    }
    return data;
}

async function addTopic(topicData) {
     const { data: { user } } = await supabase.auth.getUser();
     if (!user) {
         console.error('User not logged in to add topic');
         return null;
     }

    const { data, error } = await supabase
        .from('topics')
        .insert([{ ...topicData, user_id: user.id }])
        .select()
        .single();

    if (error) {
        console.error('Error adding topic:', error);
        return null;
    }
    return data;
}

async function updateTopic(id, topicData) {
    const { data, error } = await supabase
        .from('topics')
        .update(topicData)
        .eq('id', id)
        .select()
        .single();

    if (error) {
        console.error('Error updating topic:', error);
        return null;
    }
    return data;
}

async function deleteTopic(id) {
    const { error } = await supabase
        .from('topics')
        .delete()
        .eq('id', id);

    if (error) {
        console.error('Error deleting topic:', error);
    }
}


// --- SPACED REPETITION LOGIC ---

function calculateNextDueDate(topic, quality) {
    let { ease_factor, interval } = topic;

    if (quality < 3) {
        interval = 1; // Start over
    } else {
        if (quality === 5) { // Easy
            ease_factor += 0.1;
        } else if (quality === 3) { // Hard
            ease_factor -= 0.2;
            if (ease_factor < 1.3) ease_factor = 1.3;
        }
        // quality === 4 (Good) doesn't change the ease factor

        interval = Math.round(interval * ease_factor);
    }

    const today = new Date();
    const nextDueDate = new Date(today.setDate(today.getDate() + interval));

    return {
        ...topic,
        ease_factor: parseFloat(ease_factor.toFixed(2)),
        interval: interval,
        last_reviewed: new Date().toISOString().slice(0, 10),
        due_date: nextDueDate.toISOString().slice(0, 10),
    };
}

export {
    getSession,
    signUp,
    signIn,
    signOut,
    getTopics,
    getTopic,
    addTopic,
    updateTopic,
    deleteTopic,
    calculateNextDueDate
}
